import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { FORBIDDEN_TEXT } from '@/shared/api/failure'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }
const NOON = new Date('2026-11-30T15:00:00Z')

function captureCalls() {
  const calls: string[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/admin/sales')) {
      calls.push(`${request.method} ${url.pathname}${decodeURIComponent(url.search)}`)
    }
  })
  return calls
}

async function openSales(route = '/admin/vendas') {
  const user = userEvent.setup()
  const rendered = await renderRoute(route, { session: admin })
  await screen.findByRole('heading', { name: 'Vendas' })
  return { user, ...rendered }
}

beforeAll(async () => {
  await import('./SalesPage')
}, 60_000)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOON)
  db.dailySales = { '2026-11-10': 100.1, '2026-11-12': 250, '2026-11-20': 250 }
  db.topProducts = [{ productId: 'p-1', productName: 'Mouse sem fio', quantity: 42 }]
})

afterEach(() => {
  vi.useRealTimers()
  server.events.removeAllListeners()
})

describe('Vendas', () => {
  it('abre nos últimos 30 dias, com resumo e hora da leitura', async () => {
    const calls = captureCalls()
    await openSales()
    expect(screen.getByText('Pedidos confirmados, enviados e entregues')).toBeInTheDocument()
    expect(await screen.findByText('R$ 600,10')).toBeInTheDocument()
    expect(calls).toContain('GET /admin/sales/daily?from=2026-11-01&to=2026-11-30')
    expect(calls).toContain('GET /admin/sales/top-products?limit=10')
    const summary = screen.getByRole('list', { name: 'Resumo do período' })
    expect(within(summary).getByText('Total no período')).toBeInTheDocument()
    expect(within(summary).getByText('Dias com venda')).toBeInTheDocument()
    expect(within(summary).getByText('3 de 30')).toBeInTheDocument()
    expect(within(summary).getByText('Melhor dia')).toBeInTheDocument()
    expect(within(summary).getByText('20/11')).toBeInTheDocument()
    expect(within(summary).getByText('R$ 250,00')).toBeInTheDocument()
    expect(screen.getByText('Lido às 12:00')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Pedidos confirmados levam alguns segundos para entrar nos números, e um cancelamento pode mudar um dia que já passou.',
      ),
    ).toBeInTheDocument()
  })

  it('Atualizar relê o período e os mais vendidos', async () => {
    const { user } = await openSales()
    await screen.findByText('Lido às 12:00')
    const calls = captureCalls()
    vi.setSystemTime(new Date(NOON.getTime() + 60_000))
    await user.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(await screen.findByText('Lido às 12:01')).toBeInTheDocument()
    expect(calls).toEqual(
      expect.arrayContaining([
        'GET /admin/sales/daily?from=2026-11-01&to=2026-11-30',
        'GET /admin/sales/top-products?limit=10',
      ]),
    )
  })

  it('Atualizar que falha diz de quando são os números', async () => {
    const { user } = await openSales()
    await screen.findByText('Lido às 12:00')
    server.use(http.get(`${API_URL}/admin/sales/daily`, () => errorBody(503)))
    vi.setSystemTime(new Date(NOON.getTime() + 60_000))
    await user.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(
      await screen.findByText(
        'Não deu para atualizar. Os números são de 12:00.',
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Lido às 12:00')).toBeInTheDocument()
  })

  it('Atualizar que falha nos mais vendidos avisa e mantém a lista', async () => {
    const { user } = await openSales()
    const section = await screen.findByRole('region', { name: 'Mais vendidos' })
    await within(section).findByRole('table')
    server.use(http.get(`${API_URL}/admin/sales/top-products`, () => errorBody(503)))
    await user.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(
      await within(section).findByText(
        'Não deu para atualizar os mais vendidos.',
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument()
    expect(within(section).getByRole('table')).toBeInTheDocument()
  })

  it('mais vendidos rápidos não piscam o esqueleto', async () => {
    server.use(
      http.get(`${API_URL}/admin/sales/top-products`, async () => {
        await delay(150)
        return HttpResponse.json([])
      }),
    )
    await openSales()
    const section = screen.getByRole('region', { name: 'Mais vendidos' })
    expect(section.querySelector('[aria-hidden="true"].block')).toBeNull()
    expect(await within(section).findByText('Nenhuma venda ainda.')).toBeInTheDocument()
  })

  it('Aplicar leva o período à URL e lê de novo', async () => {
    const { user, router } = await openSales()
    await screen.findByText('Lido às 12:00')
    const calls = captureCalls()
    await user.clear(screen.getByLabelText('De'))
    await user.type(screen.getByLabelText('De'), '10/11/2026')
    await user.clear(screen.getByLabelText('Até'))
    await user.type(screen.getByLabelText('Até'), '20/11/2026')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ de: '2026-11-10', ate: '2026-11-20' }),
    )
    await waitFor(() =>
      expect(calls).toContain('GET /admin/sales/daily?from=2026-11-10&to=2026-11-20'),
    )
  })

  it('início depois do fim mostra o erro e não chama a API', async () => {
    const { user } = await openSales()
    await screen.findByText('Lido às 12:00')
    const calls = captureCalls()
    await user.clear(screen.getByLabelText('De'))
    await user.type(screen.getByLabelText('De'), '20/11/2026')
    await user.clear(screen.getByLabelText('Até'))
    await user.type(screen.getByLabelText('Até'), '10/11/2026')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(await screen.findByText('O início precisa ser até o fim.')).toBeInTheDocument()
    expect(calls).toEqual([])
  })

  it('data digitada que não existe diz que é inválida', async () => {
    const { user } = await openSales()
    await screen.findByText('Lido às 12:00')
    const calls = captureCalls()
    await user.clear(screen.getByLabelText('De'))
    await user.type(screen.getByLabelText('De'), '31/02/2026')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(await screen.findByText('Data inválida. Use dd/mm/aaaa.')).toBeInTheDocument()
    expect(screen.queryByText('Informe a data de início.')).not.toBeInTheDocument()
    expect(calls).toEqual([])
  })

  it('cada calendário diz de qual data é', async () => {
    await openSales()
    expect(await screen.findByRole('button', { name: 'Abrir calendário: De' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir calendário: Até' })).toBeInTheDocument()
  })

  it('período inválido na URL abre nos últimos 30 dias', async () => {
    const calls = captureCalls()
    await openSales('/admin/vendas?de=2026-13-45')
    await waitFor(() =>
      expect(calls).toContain('GET /admin/sales/daily?from=2026-11-01&to=2026-11-30'),
    )
  })

  it('Mais vendidos mostra produto e unidades, e diz que não segue o período', async () => {
    await openSales()
    const section = screen.getByRole('region', { name: 'Mais vendidos' })
    expect(await within(section).findByText('Mouse sem fio')).toBeInTheDocument()
    expect(within(section).getByText('42')).toBeInTheDocument()
    expect(
      within(section).getByText(
        'Unidades vendidas desde o início da loja. Não segue o período acima.',
      ),
    ).toBeInTheDocument()
  })

  it('sem vendas, Mais vendidos diz que não há nenhuma ainda', async () => {
    db.topProducts = []
    await openSales()
    expect(await screen.findByText('Nenhuma venda ainda.')).toBeInTheDocument()
  })
})

describe('Refazer relatório', () => {
  it('explica quando usar, faz um POST só no clique duplo e relê o diário', async () => {
    const { user } = await openSales()
    await screen.findByText('Lido às 12:00')
    expect(
      screen.getByText(
        'Os números parecem errados? Refazer o relatório relê todos os pedidos. Leva alguns segundos e pode ser repetido.',
      ),
    ).toBeInTheDocument()
    const calls = captureCalls()
    await user.dblClick(screen.getByRole('button', { name: 'Refazer relatório' }))
    expect(
      await screen.findByText('Relatório refeito. Nenhum pedido precisou ser regravado.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(calls).toContain('GET /admin/sales/daily?from=2026-11-01&to=2026-11-30'),
    )
    expect(calls.filter((call) => call.startsWith('POST'))).toHaveLength(1)
  })

  it.each([
    [504, 'Pode ainda estar rodando. Atualize em instantes.'],
    [503, 'O serviço de pedidos não respondeu. Nada se perdeu. Tente de novo.'],
  ])('com %i, explica o que aconteceu', async (status, text) => {
    server.use(http.post(`${API_URL}/admin/sales/rebuild`, () => errorBody(status)))
    const { user } = await openSales()
    await user.click(screen.getByRole('button', { name: 'Refazer relatório' }))
    expect(await screen.findByText(text)).toBeInTheDocument()
  })
})

describe('Falhas de leitura', () => {
  it('diário fora não derruba os mais vendidos', async () => {
    server.use(http.get(`${API_URL}/admin/sales/daily`, () => errorBody(503)))
    await openSales()
    expect(
      await screen.findByText('As vendas do período não carregaram', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByText('Mouse sem fio')).toBeInTheDocument()
  })

  it('mais vendidos fora mostra o próprio erro', async () => {
    server.use(http.get(`${API_URL}/admin/sales/top-products`, () => errorBody(503)))
    await openSales()
    expect(
      await screen.findByText('Os mais vendidos não carregaram', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('com 403, diz que a conta não tem acesso', async () => {
    server.use(
      http.get(`${API_URL}/admin/sales/daily`, () => errorBody(403)),
      http.get(`${API_URL}/admin/sales/top-products`, () => HttpResponse.json([])),
    )
    await openSales()
    expect(await screen.findByText(FORBIDDEN_TEXT)).toBeInTheDocument()
  })
})
