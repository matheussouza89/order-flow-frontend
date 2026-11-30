import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { createOrder } from '@/mocks/db'
import { mockTokens } from '@/mocks/handlers'
import { products } from '@/mocks/data/products'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { findRecentPendingOrder } from './api'

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens())
})

describe('findRecentPendingOrder', () => {
  it('pede só o pedido mais novo', async () => {
    let query = ''
    server.use(
      http.get(`${API_URL}/orders`, ({ request }) => {
        query = new URL(request.url).search
        return new Response(
          JSON.stringify({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0 }),
          {
            headers: { 'Content-Type': 'application/json' },
          },
        )
      }),
    )
    await findRecentPendingOrder(0)
    expect(query).toBe('?page=0&size=1')
  })

  it('devolve o pendente criado até 5 s antes do clique', async () => {
    const clickedAt = Date.parse('2026-11-20T13:14:05Z')
    const order = createOrder(
      [{ productId: products[0]!.id, quantity: 1 }],
      'PENDING',
      '2026-11-20T13:14:00Z',
    )
    await expect(findRecentPendingOrder(clickedAt)).resolves.toMatchObject({ id: order.id })
  })

  it('ignora pedido antigo ou que não está pendente', async () => {
    const clickedAt = Date.parse('2026-11-20T13:14:05Z')
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'PENDING', '2026-11-20T13:13:59Z')
    await expect(findRecentPendingOrder(clickedAt)).resolves.toBeNull()
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED', '2026-11-20T13:14:06Z')
    await expect(findRecentPendingOrder(clickedAt)).resolves.toBeNull()
  })
})
