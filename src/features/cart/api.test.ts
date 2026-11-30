import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL, api } from '@/shared/api/client'
import { addCartItem, fetchCart, removeCartItem, setCartItemQuantity } from './api'

describe('fetchCart', () => {
  it('trata 404 como carrinho vazio', async () => {
    server.use(http.get(`${API_URL}/cart`, () => errorBody(404, 'Could not find: cliente-1')))
    await expect(fetchCart()).resolves.toEqual({ items: [], total: 0 })
  })
})

describe('mutações', () => {
  it('adiciona com POST, define com PUT e remove com DELETE, sem repetir depois de refresh', async () => {
    const seen: { method: string; path: string; body: unknown }[] = []
    const configs: unknown[] = []
    const interceptor = api.interceptors.request.use((config) => {
      configs.push(config.noRetryAfterRefresh)
      return config
    })
    const record = async ({ request }: { request: Request }) => {
      const body = request.method === 'DELETE' ? null : await request.json()
      seen.push({ method: request.method, path: new URL(request.url).pathname, body })
      return HttpResponse.json({ id: 'c', items: [], total: 0 })
    }
    server.use(
      http.post(`${API_URL}/cart/items`, record),
      http.put(`${API_URL}/cart/items/:id`, record),
      http.delete(`${API_URL}/cart/items/:id`, record),
    )
    await addCartItem('p-1', 2)
    await setCartItemQuantity('p-1', 3)
    await removeCartItem('p-1')
    api.interceptors.request.eject(interceptor)
    expect(seen).toEqual([
      { method: 'POST', path: '/cart/items', body: { productId: 'p-1', quantity: 2 } },
      { method: 'PUT', path: '/cart/items/p-1', body: { quantity: 3 } },
      { method: 'DELETE', path: '/cart/items/p-1', body: null },
    ])
    expect(configs).toEqual([true, true, true])
  })
})
