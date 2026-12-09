import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { products } from '@/mocks/data/products'
import { createOrder } from '@/mocks/db'
import { mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { deliverOrder, fetchAdminOrders, shipOrder } from './api'

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens('admin', 'ADMIN'))
})

function captureOrdersQuery() {
  const captured = { search: '' }
  server.use(
    http.get(`${API_URL}/orders`, ({ request }) => {
      captured.search = decodeURIComponent(new URL(request.url).search)
      return HttpResponse.json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })
    }),
  )
  return captured
}

describe('fetchAdminOrders', () => {
  it('ordena por status com desempate pelos mais novos e pelo id', async () => {
    const captured = captureOrdersQuery()
    await fetchAdminOrders({ page: 2, ordem: 'status' })
    expect(captured.search).toBe(
      '?page=1&size=20&sort=status,asc&sort=createdAt,desc&sort=id,asc',
    )
  })

  it('por padrão, dos mais novos para os mais antigos', async () => {
    const captured = captureOrdersQuery()
    await fetchAdminOrders({ page: 1, ordem: 'recentes' })
    expect(captured.search).toBe('?page=0&size=20&sort=createdAt,desc&sort=id,asc')
  })
})

describe('transições do admin', () => {
  it('shipOrder envia o pedido', async () => {
    const order = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
    let path = ''
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') path = new URL(request.url).pathname
    })
    await expect(shipOrder(order.id)).resolves.toMatchObject({ status: 'SHIPPED' })
    expect(path).toBe(`/orders/${order.id}/ship`)
    server.events.removeAllListeners()
  })

  it('deliverOrder entrega o pedido', async () => {
    const order = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'SHIPPED')
    let path = ''
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') path = new URL(request.url).pathname
    })
    await expect(deliverOrder(order.id)).resolves.toMatchObject({ status: 'DELIVERED' })
    expect(path).toBe(`/orders/${order.id}/deliver`)
    server.events.removeAllListeners()
  })
})
