import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db, updateOrderStatus } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import type { OrderStatus, PaymentStatus } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }

function orderWith(status: OrderStatus, paymentStatus?: PaymentStatus) {
  const order = createOrder(
    [{ productId: products[1]!.id, quantity: 2 }],
    status,
    '2026-11-18T17:32:00Z',
  )
  if (paymentStatus) {
    db.payments.push({
      id: `pay-${order.id}`,
      orderId: order.id,
      amount: order.total,
      status: paymentStatus,
      gatewayReference: paymentStatus === 'APPROVED' ? 'ch_abc123def456' : null,
      reason: paymentStatus === 'FAILED' ? 'SocketTimeoutException' : null,
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    })
  }
  return order
}

async function openOrder(id: string) {
  const rendered = await renderRoute(`/admin/pedidos/${id}`, { session: admin })
  await screen.findByRole('heading', { name: `Pedido ${id.slice(0, 8)}` })
  return rendered
}

describe('Pedido no backoffice', () => {
  it('mostra o número inteiro, as etapas, os itens, o total e o pagamento para o admin', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await openOrder(order.id)
    expect(screen.getByText(order.id)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar número' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Andamento do pedido' })).toBeInTheDocument()
    const items = screen.getByRole('table', { name: 'Itens do pedido' })
    expect(within(items).getByText(products[1]!.name)).toBeInTheDocument()
    expect(
      within(items).getAllByText(formatMoney(order.total).replace(/\s/g, ' ')).length,
    ).toBeGreaterThan(0)
    const payment = screen.getByRole('region', { name: 'Pagamento' })
    expect(
      await within(payment).findByText('Referência no gateway: ch_abc123def456.'),
    ).toBeInTheDocument()
  })

  it('enquanto o pagamento carrega, diz que está consultando', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    server.use(http.get(`${API_URL}/payments/orders/:id`, () => delay('infinite')))
    await openOrder(order.id)
    const button = screen.getByRole('button', { name: 'Marcar enviado' })
    expect(button).toBeDisabled()
    expect(button).toHaveAccessibleDescription('Consultando o pagamento')
  })

  it('confirmado e aprovado tem Marcar enviado ativo', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await openOrder(order.id)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Marcar enviado' })).toBeEnabled(),
    )
  })

  it('com falha no pagamento, o envio fica desativado com o motivo', async () => {
    const order = orderWith('CONFIRMED', 'FAILED')
    await openOrder(order.id)
    expect(await screen.findByText('Pagamento não aprovado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marcar enviado' })).toBeDisabled()
  })

  it('enviado tem Marcar entregue', async () => {
    const order = orderWith('SHIPPED', 'APPROVED')
    await openOrder(order.id)
    expect(screen.getByRole('button', { name: 'Marcar entregue' })).toBeEnabled()
  })

  it('pendente não oferece Confirmar', async () => {
    const order = orderWith('PENDING')
    await openOrder(order.id)
    expect(screen.queryByRole('button', { name: /Confirmar/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Marcar enviado' })).toBeNull()
  })

  it('com 409 no envio e o pedido já enviado, diz que já tinha sido enviado', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    server.use(
      http.post(`${API_URL}/orders/:id/ship`, () => {
        updateOrderStatus(order.id, 'SHIPPED')
        return errorBody(409, 'Only confirmed orders can be shipped')
      }),
    )
    const user = userEvent.setup()
    await openOrder(order.id)
    const button = screen.getByRole('button', { name: 'Marcar enviado' })
    await waitFor(() => expect(button).toBeEnabled())
    await user.click(button)
    expect(await screen.findByText('Este pedido já tinha sido enviado.')).toBeInTheDocument()
  })

  it('pedido que não existe mostra Página não encontrada', async () => {
    await renderRoute('/admin/pedidos/00000000-0000-4000-8000-000000000000', { session: admin })
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir para Pedidos' })).toHaveAttribute('href', '/admin')
    expect(screen.queryByRole('link', { name: 'Ir para o catálogo' })).toBeNull()
  })
})

describe('Cancelar pedido no backoffice', () => {
  function countCancels() {
    const counter = { count: 0 }
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/cancel')) counter.count += 1
    })
    return counter
  }

  afterEach(() => {
    server.events.removeAllListeners()
  })

  async function openDialog(id: string) {
    const user = userEvent.setup()
    await openOrder(id)
    await user.click(screen.getByRole('button', { name: 'Cancelar pedido' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: `Cancelar o pedido ${id.slice(0, 8)}?`,
    })
    return { user, dialog }
  }

  it('pendente: diz que nada foi cobrado e abre com o foco em Manter pedido', async () => {
    const order = orderWith('PENDING')
    const { dialog } = await openDialog(order.id)
    expect(within(dialog).getByText('Nada foi cobrado.')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Manter pedido' })).toHaveFocus(),
    )
  })

  it('Manter pedido fecha sem cancelar', async () => {
    const order = orderWith('PENDING')
    const cancels = countCancels()
    const { user, dialog } = await openDialog(order.id)
    await user.click(within(dialog).getByRole('button', { name: 'Manter pedido' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(cancels.count).toBe(0)
  })

  it('Cancelar pedido no diálogo cancela e confirma', async () => {
    const order = orderWith('PENDING')
    const { user, dialog } = await openDialog(order.id)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar pedido' }))
    expect(await screen.findByText('Pedido cancelado')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(screen.getByText('Cancelado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: `Pedido ${order.id.slice(0, 8)}` }),
      ).toHaveFocus(),
    )
  })

  it('confirmado e aprovado avisa que o estorno é fora do OrderFlow', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    const { dialog } = await openDialog(order.id)
    expect(
      within(dialog).getByText(
        'Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow.',
      ),
    ).toBeInTheDocument()
  })

  it('confirmado e recusado diz que nada foi cobrado', async () => {
    const order = orderWith('CONFIRMED', 'DECLINED')
    const { dialog } = await openDialog(order.id)
    expect(
      await within(dialog).findByText('O pagamento foi recusado: nada foi cobrado.'),
    ).toBeInTheDocument()
  })

  it.each(['SHIPPED', 'DELIVERED', 'CANCELLED'] as const)(
    '%s não tem Cancelar pedido',
    async (status) => {
      const order = orderWith(status)
      await openOrder(order.id)
      expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull()
    },
  )

  it('com 504 e o pedido já cancelado, diz que já tinha sido cancelado', async () => {
    const order = orderWith('PENDING')
    server.use(
      http.post(`${API_URL}/orders/:id/cancel`, () => {
        updateOrderStatus(order.id, 'CANCELLED')
        return errorBody(504)
      }),
    )
    const { user, dialog } = await openDialog(order.id)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar pedido' }))
    expect(await screen.findByText('Este pedido já tinha sido cancelado.')).toBeInTheDocument()
  })
})
