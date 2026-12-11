import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import type { NotificationResponse, NotificationState } from '@/shared/api/types'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }
const FAILED_ORDER = '3f2a9c41-0000-4000-8000-000000000001'
const LAST_ERROR = 'MailSendException: Connection refused: smtp:1025'

function notification(
  state: NotificationState,
  index: number,
  extra: Partial<NotificationResponse> = {},
): NotificationResponse {
  return {
    id: `n-${state}-${index}`,
    orderId: `0000000${index}-0000-4000-8000-00000000000${index}`,
    orderStatus: 'CONFIRMED',
    state,
    attempts: 1,
    lastError: null,
    updatedAt: '2026-11-18T10:00:00Z',
    ...extra,
  }
}

function captureCalls() {
  const calls: string[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/admin/notifications')) {
      calls.push(`${request.method} ${url.pathname}${decodeURIComponent(url.search)}`)
    }
  })
  return calls
}

async function openNotifications(route = '/admin/notificacoes') {
  const user = userEvent.setup()
  const rendered = await renderRoute(route, { session: admin })
  await screen.findByRole('heading', { name: 'Notificações' })
  return { user, ...rendered }
}

async function rowOf(orderId: string) {
  const link = await screen.findByRole('link', { name: `Pedido ${orderId.slice(0, 8)}` })
  return link.closest('tr')!
}

beforeEach(() => {
  db.notifications = [
    notification('FAILED', 1, {
      orderId: FAILED_ORDER,
      attempts: 3,
      lastError: LAST_ERROR,
      updatedAt: '2026-11-19T11:12:00Z',
    }),
    notification('FAILED', 2),
    notification('PENDING', 3),
    notification('SENT', 4),
    notification('SENT', 5),
    notification('SENT', 6),
    notification('NO_RECIPIENT', 7),
  ]
})

afterEach(() => {
  server.events.removeAllListeners()
})

describe('Notificações', () => {
  it('abre em Falhou, com a contagem de cada estado', async () => {
    const calls = captureCalls()
    await openNotifications()
    expect(screen.getByText('E-mails de pedido para os clientes')).toBeInTheDocument()
    const states = screen.getByRole('group', { name: 'Estado' })
    const counts = [
      ['Falhou', '2'],
      ['Na fila', '1'],
      ['Enviada', '3'],
      ['Sem destinatário', '1'],
      ['Substituída', '0'],
    ]
    for (const [label, count] of counts) {
      expect(
        await within(states).findByRole('button', { name: `${label} ${count}` }),
      ).toBeInTheDocument()
    }
    expect(within(states).getAllByRole('button')).toHaveLength(5)
    expect(within(states).getByRole('button', { name: 'Falhou 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(states).getByRole('button', { name: 'Enviada 3' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(calls).toContain('GET /admin/notifications?state=SENT&page=0&size=1')
  })

  it('mostra pedido, aviso, tentativas, último erro e data', async () => {
    const { user } = await openNotifications()
    const row = await rowOf(FAILED_ORDER)
    expect(within(row).getByRole('link', { name: 'Pedido 3f2a9c41' })).toHaveAttribute(
      'href',
      `/admin/pedidos/${FAILED_ORDER}`,
    )
    expect(within(row).getByText('Confirmado')).toBeInTheDocument()
    expect(within(row).getByText('3')).toBeInTheDocument()
    expect(within(row).getByText(LAST_ERROR)).toHaveClass('font-mono')
    expect(within(row).getByText('19/11, 08:12')).toBeInTheDocument()
    await user.click(within(row).getByRole('button', { name: 'Copiar número' }))
    expect(await navigator.clipboard.readText()).toBe(FAILED_ORDER)
    expect(screen.getByRole('columnheader', { name: 'Último erro' })).toBeInTheDocument()
  })

  it('escolher Enviada leva o estado à URL e tira o último erro', async () => {
    const { user, router } = await openNotifications()
    await rowOf(FAILED_ORDER)
    await user.click(await screen.findByRole('button', { name: 'Enviada 3' }))
    await waitFor(() => expect(router.state.location.search).toEqual({ estado: 'enviada' }))
    await rowOf('00000004-0000-4000-8000-000000000004')
    expect(screen.queryByRole('columnheader', { name: 'Último erro' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviada 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('estado sem notificação diz qual está vazio', async () => {
    await openNotifications('/admin/notificacoes?estado=substituida')
    expect(await screen.findByText('Nenhuma notificação em "Substituída".')).toBeInTheDocument()
  })

  it('com 503 duas vezes, a lista diz que não carregou', async () => {
    server.use(http.get(`${API_URL}/admin/notifications`, () => errorBody(503)))
    await openNotifications()
    expect(
      await screen.findByText('As notificações não carregaram', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })
})

describe('Página além da última', () => {
  it('volta para a última página do estado', async () => {
    const { router } = await openNotifications('/admin/notificacoes?page=4')
    expect(await rowOf(FAILED_ORDER)).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})
    expect(router.history.length).toBe(1)
  })
})

describe('Importar contatos', () => {
  it('explica quando usar, faz um POST só e relê as contagens', async () => {
    db.contactsToImport = 5
    const { user } = await openNotifications()
    await screen.findByRole('button', { name: 'Falhou 2' })
    expect(
      screen.getByText(
        '"Importar contatos" copia os e-mails dos clientes para o serviço de avisos. Rode uma vez ao começar; ajuda só os avisos ainda na fila.',
      ),
    ).toBeInTheDocument()
    const calls = captureCalls()
    await user.dblClick(screen.getByRole('button', { name: 'Importar contatos' }))
    expect(await screen.findByText('5 contatos importados.')).toBeInTheDocument()
    await waitFor(() =>
      expect(calls).toContain('GET /admin/notifications?state=FAILED&page=0&size=1'),
    )
    expect(calls.filter((call) => call.startsWith('POST'))).toHaveLength(1)
  })

  it.each([
    [503, 'O serviço de contas não respondeu. O que já foi copiado fica. Tente de novo.'],
    [504, 'Pode ainda estar rodando. Atualize em instantes.'],
  ])('com %i, explica o que aconteceu', async (status, text) => {
    server.use(http.post(`${API_URL}/admin/notifications/contacts/import`, () => errorBody(status)))
    const { user } = await openNotifications()
    await user.click(screen.getByRole('button', { name: 'Importar contatos' }))
    expect(await screen.findByText(text)).toBeInTheDocument()
  })
})
