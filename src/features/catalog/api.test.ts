import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { fetchProducts } from './api'

describe('fetchProducts', () => {
  it('pede a página da API (base 0), 12 itens e a ordenação com desempate, sem token', async () => {
    let seen: { url: URL; auth: string | null } | null = null
    server.use(
      http.get(`${API_URL}/products`, ({ request }) => {
        seen = { url: new URL(request.url), auth: request.headers.get('Authorization') }
        return HttpResponse.json({
          content: [],
          page: 1,
          size: 12,
          totalElements: 0,
          totalPages: 0,
        })
      }),
    )
    await fetchProducts({ page: 2, sort: 'menor-preco' })
    expect(seen).not.toBeNull()
    const { url, auth } = seen as unknown as { url: URL; auth: string | null }
    expect(url.searchParams.get('page')).toBe('1')
    expect(url.searchParams.get('size')).toBe('12')
    expect(url.searchParams.getAll('sort')).toEqual(['price,asc', 'id,asc'])
    expect(auth).toBeNull()
  })
})
