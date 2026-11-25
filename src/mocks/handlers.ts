import { http, HttpResponse, type RequestHandler } from 'msw'
import type { ProductResponse } from '@/shared/api/types'
import { products } from './data/products'

export const API = 'http://localhost:8080'

export function errorBody(status: number, message = '', errors: Record<string, string> = {}) {
  return HttpResponse.json({ status, message, errors }, { status })
}

export const authHandlers: RequestHandler[] = [
  http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
]

function compare(field: string, direction: string) {
  const factor = direction === 'desc' ? -1 : 1
  return (a: ProductResponse, b: ProductResponse) => {
    const left = a[field as keyof ProductResponse] ?? ''
    const right = b[field as keyof ProductResponse] ?? ''
    if (left < right) return -factor
    if (left > right) return factor
    return 0
  }
}

export const catalogHandlers: RequestHandler[] = [
  http.get(`${API}/products`, ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? 0)
    const size = Number(url.searchParams.get('size') ?? 20)
    const [field = 'createdAt', direction = 'desc'] = (
      url.searchParams.get('sort') ?? 'createdAt,desc'
    ).split(',')
    const sorted = [...products].sort(compare(field, direction))
    return HttpResponse.json({
      content: sorted.slice(page * size, page * size + size),
      page,
      size,
      totalElements: sorted.length,
      totalPages: Math.ceil(sorted.length / size),
    })
  }),
  http.get(`${API}/products/:id`, ({ params }) => {
    const product = products.find((item) => item.id === params.id)
    return product ? HttpResponse.json(product) : errorBody(404, `Could not find: ${params.id}`)
  }),
]

export const handlers: RequestHandler[] = [...authHandlers, ...catalogHandlers]
