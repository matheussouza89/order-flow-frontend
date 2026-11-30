import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import type { OrderStatus, PaymentStatus } from '@/shared/api/types'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }

function orderWith(status: OrderStatus, paymentStatus?: PaymentStatus) {
  const order = createOrder(
    [{ productId: products[1]!.id, quantity: 1 }],
    status,
    '2026-11-18T17:32:00Z',
  )
  if (paymentStatus) {
    db.payments.push({
      id: `pay-${order.id}`,
      orderId: order.id,
      amount: order.total,
      status: paymentStatus,
      gatewayReference: paymentStatus === 'APPROVED' ? 'ch_123' : null,
      reason: paymentStatus === 'DECLINED' ? 'insufficient_funds' : null,
      createdAt: '2026-11-18T17:32:00Z',
      updatedAt: '2026-11-18T17:32:00Z',
    })
  }
  return order
}

describe('Pedido', () => {
  it('mostra código, data, número inteiro e copia o número', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(
      await screen.findByRole('heading', { name: `Pedido ${order.id.slice(0, 8)}` }),
    ).toBeVisible()
    expect(screen.getByText('Feito em 18/11/2026, 14:32')).toBeInTheDocument()
    expect(screen.getByText(order.id)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copiar número' }))
    expect(await navigator.clipboard.readText()).toBe(order.id)
    expect(await screen.findByText('Número copiado')).toBeInTheDocument()
  })

  it('marca a etapa atual', async () => {
    const order = orderWith('SHIPPED', 'APPROVED')
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    const steps = await screen.findByRole('list', { name: 'Andamento do pedido' })
    expect(within(steps).getByText('Enviado').closest('li')).toHaveAttribute('aria-current', 'step')
  })

  it('pedido cancelado mostra Cancelado sem etapas', async () => {
    const order = orderWith('CANCELLED')
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(await screen.findAllByText('Cancelado')).not.toHaveLength(0)
    expect(screen.queryByRole('list', { name: 'Andamento do pedido' })).toBeNull()
  })

  it('confirmado sem recusa explica por que não há cancelar', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(
      await screen.findByText('Pedidos confirmados não podem ser cancelados pela loja.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull()
  })

  it('com pagamento recusado, deixa cancelar', async () => {
    const order = orderWith('CONFIRMED', 'DECLINED')
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    await waitFor(() => expect(db.orders.find((o) => o.id === order.id)?.status).toBe('CANCELLED'))
  })

  it('não cria link para o produto do item', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await screen.findByRole('heading', { name: `Pedido ${order.id.slice(0, 8)}` })
    expect(screen.queryByRole('link', { name: products[1]!.name })).toBeNull()
  })

  it('relê o pedido quando a janela volta ao foco', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    let reads = 0
    server.use(
      http.get(`${API_URL}/orders/:id`, () => {
        reads += 1
        return HttpResponse.json(db.orders.find((o) => o.id === order.id))
      }),
    )
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await screen.findByRole('heading', { name: `Pedido ${order.id.slice(0, 8)}` })
    const before = reads
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new Event('focus'))
    })
    await waitFor(() => expect(reads).toBeGreaterThan(before))
  })

  it('no celular, o pagamento vem antes dos itens e as etapas ficam na vertical', async () => {
    const order = orderWith('CONFIRMED', 'APPROVED')
    await renderRoute(`/pedidos/${order.id}`, { session: customer, width: 360 })
    const payment = await screen.findByRole('region', { name: 'Pagamento' })
    const items = screen.getByRole('list', { name: 'Itens do pedido' })
    expect(payment.compareDocumentPosition(items) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Andamento do pedido' })).toHaveAttribute(
      'data-orientation',
      'vertical',
    )
  })
})
