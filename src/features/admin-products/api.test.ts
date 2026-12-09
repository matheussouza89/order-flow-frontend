import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { db } from '@/mocks/db'
import { mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { deleteProduct, fetchAdminProducts, updateProduct } from './api'

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens('admin', 'ADMIN'))
})

afterEach(() => {
  server.events.removeAllListeners()
})

describe('fetchAdminProducts', () => {
  it('pede 20 por página, dos mais novos, com desempate pelo id', async () => {
    const captured = { search: '' }
    server.use(
      http.get(`${API_URL}/products`, ({ request }) => {
        captured.search = decodeURIComponent(new URL(request.url).search)
        return HttpResponse.json({
          content: [],
          page: 1,
          size: 20,
          totalElements: 0,
          totalPages: 0,
        })
      }),
    )
    await fetchAdminProducts(2)
    expect(captured.search).toBe('?page=1&size=20&sort=createdAt,desc&sort=id,asc')
  })
})

describe('mutações de produto', () => {
  it('updateProduct manda os três campos, mesmo com descrição null', async () => {
    const product = db.products[0]!
    let body: unknown
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT') body = await request.clone().json()
    })
    await updateProduct(product.id, { name: 'Mouse', description: null, price: 10 })
    expect(body).toEqual({ name: 'Mouse', description: null, price: 10 })
  })

  it('deleteProduct faz DELETE no produto', async () => {
    const product = db.products[0]!
    let call = ''
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'DELETE') call = new URL(request.url).pathname
    })
    await deleteProduct(product.id)
    expect(call).toBe(`/products/${product.id}`)
  })
})
