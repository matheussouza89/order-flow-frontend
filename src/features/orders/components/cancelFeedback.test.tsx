import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

describe('cancelar pedido com pagamento recusado', () => {
  it('avisa quando o cancelamento não chegou e o pedido continua confirmado', async () => {
    const order = createOrder([{ productId: products[1]!.id, quantity: 1 }], 'CONFIRMED')
    db.payments.push({
      id: 'pg',
      orderId: order.id,
      amount: order.total,
      status: 'DECLINED',
      gatewayReference: null,
      reason: 'insufficient_funds',
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    })
    server.use(
      http.post(`${API_URL}/orders/:id/cancel`, () => errorBody(503, 'Service unavailable')),
    )
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: { userId: 'cliente-1', role: 'USER' } })
    await user.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    expect(
      await screen.findByText(
        'O cancelamento não chegou. Conferimos: o pedido continua confirmado. Você pode cancelar de novo.',
      ),
    ).toBeVisible()
  })
})
