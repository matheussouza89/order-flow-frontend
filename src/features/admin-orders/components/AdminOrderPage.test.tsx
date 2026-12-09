import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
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
    expect(within(items).getAllByText(formatMoney(order.total).replace(/\s/g, ' ')).length).toBeGreaterThan(0)
    const payment = screen.getByRole('region', { name: 'Pagamento' })
    expect(
      await within(payment).findByText('Referência no gateway: ch_abc123def456.'),
    ).toBeInTheDocument()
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
  })
})
