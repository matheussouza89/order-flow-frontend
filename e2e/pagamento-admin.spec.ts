import { expect, test } from '@playwright/test'
import { ADMIN, API_URL, createPaidOrder, loginApi } from './support/api'

test('o admin lê o pagamento do pedido de outro cliente', async ({ request }) => {
  test.setTimeout(60_000)
  const { orderId } = await createPaidOrder(request)
  const token = await loginApi(request, ADMIN)

  const response = await request.get(`${API_URL}/payments/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  expect(response.status()).toBe(200)
  expect(await response.json()).toMatchObject({ orderId, status: 'APPROVED' })
})
