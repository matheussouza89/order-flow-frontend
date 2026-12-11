import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { FORBIDDEN_TEXT } from '@/shared/api/failure'
import type { OrderResponse, OrderStatus, PaymentStatus } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }

function orderWith(status: OrderStatus, paymentStatus?: PaymentStatus, createdAt?: string) {
  const order = createOrder([{ productId: products[1]!.id, quantity: 1 }], status, createdAt)
  if (paymentStatus) {
    db.payments.push({
      id: `pay-${order.id}`,
      orderId: order.id,
      amount: order.total,
      status: paymentStatus,
      gatewayReference: paymentStatus === 'APPROVED' ? 'ch_123' : null,
      reason: paymentStatus === 'DECLINED' ? 'insufficient_funds' : null,
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    })
  }
  return order
}

async function rowOf(order: OrderResponse) {
  const link = await screen.findByRole('link', { name: `Pedido ${order.id.slice(0, 8)}` })
  return link.closest('tr')!
}

function countRequests(match: (method: string, path: string) => boolean) {
  const counter = { count: 0, paths: [] as string[] }
  server.events.on('request:start', ({ request }) => {
    const path = new URL(request.url).pathname
    if (match(request.method, path)) {
      counter.count += 1
      counter.paths.push(path)
    }
  })
  return counter
}

afterEach(() => {
  server.events.removeAllListeners()
})

describe('Pedidos do backoffice', () => {
  it('mostra cada pedido com código, data, status, pagamento e total', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED', '2026-11-18T17:32:00Z')
    await renderRoute('/admin', { session: admin })
    expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeInTheDocument()
    expect(screen.getByText('De todos os clientes')).toBeInTheDocument()
    const row = await rowOf(order)
    expect(
      within(row).getByRole('link', { name: `Pedido ${order.id.slice(0, 8)}` }),
    ).toHaveAttribute('href', `/admin/pedidos/${order.id}`)
    expect(within(row).getByText('18/11, 14:32')).toBeInTheDocument()
    expect(within(row).getByText('Confirmado')).toBeInTheDocument()
    expect(await within(row).findByText('Aprovado')).toBeInTheDocument()
    expect(within(row).getByText(formatMoney(order.total).replace(/\s/g, ' '))).toBeInTheDocument()
  })

  it('consulta o pagamento só dos pedidos confirmados', async () => {
    const confirmed = orderWith('CONFIRMED', 'APPROVED')
    orderWith('PENDING')
    orderWith('SHIPPED', 'APPROVED')
    orderWith('DELIVERED', 'APPROVED')
    orderWith('CANCELLED')
    const payments = countRequests(
      (method, path) => method === 'GET' && path.startsWith('/payments/'),
    )
    await renderRoute('/admin', { session: admin })
    await within(await rowOf(confirmed)).findByText('Aprovado')
    expect(payments.paths).toEqual([`/payments/orders/${confirmed.id}`])
  })

  it('com pagamento aprovado, Marcar enviado fica ativo', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await renderRoute('/admin', { session: admin })
    const row = await rowOf(order)
    await waitFor(() =>
      expect(within(row).getByRole('button', { name: 'Marcar enviado' })).toBeEnabled(),
    )
  })

  it.each([
    ['recusado', 'DECLINED', 'Pagamento não aprovado'],
    ['com falha', 'FAILED', 'Pagamento não aprovado'],
    ['sem pagamento', undefined, 'Liberado quando o pagamento for aprovado'],
  ] as const)(
    'com pagamento %s, o envio fica desativado e diz por quê',
    async (_, status, reason) => {
      const order = orderWith('CONFIRMED', status)
      await renderRoute('/admin', { session: admin })
      const row = await rowOf(order)
      expect(await within(row).findByText(reason)).toBeInTheDocument()
      expect(within(row).getByRole('button', { name: 'Marcar enviado' })).toBeDisabled()
    },
  )

  it('só a linha com o pagamento fora mostra Indisponível', async () => {
    const approved = orderWith('CONFIRMED', 'APPROVED')
    const failing = orderWith('CONFIRMED', 'APPROVED')
    const declined = orderWith('CONFIRMED', 'DECLINED')
    server.use(http.get(`${API_URL}/payments/orders/${failing.id}`, () => errorBody(503)))
    await renderRoute('/admin', { session: admin })
    const failingRow = await rowOf(failing)
    expect(
      await within(failingRow).findByText('Indisponível', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(within(failingRow).getByText('Pagamento indisponível agora')).toBeInTheDocument()
    expect(within(failingRow).getByRole('button', { name: 'Marcar enviado' })).toBeDisabled()
    const approvedRow = await rowOf(approved)
    expect(within(approvedRow).getByText('Aprovado')).toBeInTheDocument()
    expect(within(approvedRow).getByRole('button', { name: 'Marcar enviado' })).toBeEnabled()
    expect(within(await rowOf(declined)).getByText('Pagamento não aprovado')).toBeInTheDocument()
    expect(screen.getAllByText('Indisponível')).toHaveLength(1)
  })

  it('pedido enviado tem Marcar entregue', async () => {
    const order = orderWith('SHIPPED', 'APPROVED')
    await renderRoute('/admin', { session: admin })
    const row = await rowOf(order)
    expect(within(row).getByRole('button', { name: 'Marcar entregue' })).toBeEnabled()
    expect(within(row).queryByRole('button', { name: 'Marcar enviado' })).toBeNull()
  })

  it('Marcar enviado troca o status da linha e confirma', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    const user = userEvent.setup()
    await renderRoute('/admin', { session: admin })
    const button = within(await rowOf(order)).getByRole('button', { name: 'Marcar enviado' })
    await waitFor(() => expect(button).toBeEnabled())
    await user.click(button)
    expect(await screen.findByText('Pedido enviado')).toBeInTheDocument()
    await waitFor(async () => expect(within(await rowOf(order)).getByText('Enviado')).toBeVisible())
  })

  it('ordena por status e volta para a primeira página', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/admin?page=2', { session: admin })
    const select = await screen.findByLabelText('Ordenar por')
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Mais novos', 'Por status'])
    await user.selectOptions(select, 'Por status')
    await waitFor(() => expect(router.state.location.href).toBe('/admin?ordem=status'))
  })

  it('pagina de 20 em 20', async () => {
    for (let index = 0; index < 21; index += 1) orderWith('PENDING')
    await renderRoute('/admin', { session: admin })
    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument()
  })

  it('sem pedidos, diz que não há nenhum ainda', async () => {
    await renderRoute('/admin', { session: admin })
    expect(await screen.findByText('Nenhum pedido ainda')).toBeInTheDocument()
  })

  it('com o serviço fora, diz que os pedidos não carregaram', async () => {
    server.use(http.get(`${API_URL}/orders`, () => errorBody(503)))
    await renderRoute('/admin', { session: admin })
    expect(
      await screen.findByText('Os pedidos não carregaram', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('com 403, diz que a conta não tem acesso', async () => {
    server.use(http.get(`${API_URL}/orders`, () => errorBody(403)))
    await renderRoute('/admin', { session: admin })
    expect(await screen.findByText(FORBIDDEN_TEXT)).toBeInTheDocument()
  })

  it('relê os pedidos quando a janela volta ao foco', async () => {
    orderWith('PENDING')
    const reads = countRequests((method, path) => method === 'GET' && path === '/orders')
    await renderRoute('/admin', { session: admin })
    await screen.findByRole('link', { name: /^Pedido \w{8}$/ })
    const before = reads.count
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new Event('focus'))
    })
    await waitFor(() => expect(reads.count).toBeGreaterThan(before))
  })

  it('no celular, cada pedido é um card com botões de 44px', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await renderRoute('/admin', { session: admin, width: 360 })
    const list = await screen.findByRole('list', { name: 'Pedidos' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.queryByRole('table')).toBeNull()
    const button = within(list).getByRole('button', { name: 'Marcar enviado' })
    expect(button.closest('[class*="[&_button]:h-11"]')).not.toBeNull()
    expect(within(list).getByRole('link', { name: `Pedido ${order.id.slice(0, 8)}` })).toBeVisible()
  })
})

describe('Depois da ação e ao voltar', () => {
  it('Marcar enviado na linha é secundário, e a linha muda sem esperar a lista', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    const user = userEvent.setup()
    await renderRoute('/admin', { session: admin })
    const row = await rowOf(order)
    const button = await within(row).findByRole('button', { name: 'Marcar enviado' })
    await waitFor(() => expect(button).toBeEnabled())
    expect(button).toHaveClass('bg-surface')
    server.use(http.get(`${API_URL}/orders`, () => delay('infinite')))
    await user.click(button)
    expect(await within(row).findByText('Enviado')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Marcar entregue' })).toBeInTheDocument()
  })

  it('pagamento que ainda não existia é consultado de novo até chegar', async () => {
    const order = orderWith('CONFIRMED')
    await renderRoute('/admin', { session: admin })
    const row = await rowOf(order)
    expect(await within(row).findByText('Processando')).toBeInTheDocument()
    db.payments.push({
      id: `pay-${order.id}`,
      orderId: order.id,
      amount: order.total,
      status: 'APPROVED',
      gatewayReference: 'ch_123',
      reason: null,
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    })
    expect(await within(row).findByText('Aprovado', {}, { timeout: 8000 })).toBeInTheDocument()
  }, 15_000)

  it('página além da última volta para a última', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    const { router } = await renderRoute('/admin?page=9', { session: admin })
    expect(await rowOf(order)).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})
    expect(router.history.length).toBe(1)
  })
})
