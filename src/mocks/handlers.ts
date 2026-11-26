import { http, HttpResponse, type RequestHandler } from 'msw'
import type { OrderStatus, ProductResponse, TokenResponse } from '@/shared/api/types'
import { products } from './data/products'
import { cartResponse, createOrder, db, updateOrderStatus } from './db'

export const API = 'http://localhost:8080'

export function errorBody(status: number, message = '', errors: Record<string, string> = {}) {
  return HttpResponse.json({ status, message, errors }, { status })
}

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

export function mockTokens(sub = 'cliente-mock', role: 'USER' | 'ADMIN' = 'USER'): TokenResponse {
  const now = Math.floor(Date.now() / 1000)
  const payload = { iss: 'orderflow', sub, roles: [role], iat: now, exp: now + 900 }
  return {
    token: `${base64Url({ alg: 'RS256' })}.${base64Url(payload)}.mock`,
    type: 'Bearer',
    expiresIn: 900,
    refreshToken: `refresh-${sub}`,
  }
}

export const authHandlers: RequestHandler[] = [
  http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string }
    if (body.password === 'senha-errada') return errorBody(401, 'Invalid credentials')
    return HttpResponse.json(
      mockTokens(
        body.email === 'admin@exemplo.com' ? 'admin' : 'cliente-1',
        body.email === 'admin@exemplo.com' ? 'ADMIN' : 'USER',
      ),
    )
  }),
  http.post(`${API}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string }
    if (body.email === 'repetido@exemplo.com') {
      return errorBody(409, `Email ${body.email} is already registered`)
    }
    const now = new Date().toISOString()
    return HttpResponse.json(
      { id: 'cliente-1', name: body.name, email: body.email, createdAt: now, updatedAt: now },
      { status: 201 },
    )
  }),
  http.post(`${API}/auth/refresh`, () => HttpResponse.json(mockTokens())),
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

export const cartHandlers: RequestHandler[] = [
  http.get(`${API}/cart`, () =>
    db.cart.length === 0
      ? errorBody(404, 'Could not find: cliente-1')
      : HttpResponse.json(cartResponse()),
  ),
  http.post(`${API}/cart/items`, async ({ request }) => {
    const body = (await request.json()) as { productId: string; quantity: number }
    const line = db.cart.find((item) => item.productId === body.productId)
    if (line) line.quantity += body.quantity
    else db.cart.push({ productId: body.productId, quantity: body.quantity })
    return HttpResponse.json(cartResponse())
  }),
  http.put(`${API}/cart/items/:id`, async ({ params, request }) => {
    const body = (await request.json()) as { quantity: number }
    db.cart = db.cart
      .map((item) => (item.productId === params.id ? { ...item, quantity: body.quantity } : item))
      .filter((item) => item.quantity > 0)
    return HttpResponse.json(cartResponse())
  }),
  http.delete(`${API}/cart/items/:id`, ({ params }) => {
    db.cart = db.cart.filter((item) => item.productId !== params.id)
    return HttpResponse.json(cartResponse())
  }),
]

const TRANSITIONS: Record<string, { from: OrderStatus[]; to: OrderStatus; message: string }> = {
  confirm: { from: ['PENDING'], to: 'CONFIRMED', message: 'Only pending orders can be confirmed' },
  cancel: {
    from: ['PENDING', 'CONFIRMED'],
    to: 'CANCELLED',
    message: 'Only pending or confirmed orders can be cancelled',
  },
}

export const orderHandlers: RequestHandler[] = [
  http.post(`${API}/cart/checkout`, () => {
    const cart = cartResponse()
    if (db.cart.length === 0) return errorBody(404, 'Could not find: cliente-1')
    const order = createOrder(
      cart.items.map(({ productId, quantity }) => ({ productId, quantity })),
    )
    db.cart = []
    return HttpResponse.json(order)
  }),
  http.get(`${API}/orders`, ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? 0)
    const size = Number(url.searchParams.get('size') ?? 20)
    return HttpResponse.json({
      content: db.orders.slice(page * size, page * size + size),
      page,
      size,
      totalElements: db.orders.length,
      totalPages: Math.ceil(db.orders.length / size),
    })
  }),
  http.get(`${API}/orders/:id`, ({ params }) => {
    const order = db.orders.find((item) => item.id === params.id)
    return order ? HttpResponse.json(order) : errorBody(404, `Could not find: ${params.id}`)
  }),
  http.post(`${API}/orders/:id/:action`, ({ params }) => {
    const transition = TRANSITIONS[String(params.action)]
    const order = db.orders.find((item) => item.id === params.id)
    if (!transition || !order) return errorBody(404, `Could not find: ${params.id}`)
    if (!transition.from.includes(order.status)) return errorBody(409, transition.message)
    const updated = updateOrderStatus(order.id, transition.to)
    if (params.action === 'confirm') {
      const now = new Date().toISOString()
      db.payments.push({
        id: `pagamento-${order.id}`,
        orderId: order.id,
        amount: order.total,
        status: 'APPROVED',
        gatewayReference: 'ch_mock',
        reason: null,
        createdAt: now,
        updatedAt: now,
      })
    }
    return HttpResponse.json(updated)
  }),
]

export const paymentHandlers: RequestHandler[] = [
  http.get(`${API}/payments/orders/:id`, ({ params }) => {
    const payment = db.payments.find((item) => item.orderId === params.id)
    return payment ? HttpResponse.json(payment) : errorBody(404, `Could not find: ${params.id}`)
  }),
]

const USER_FIELDS = ['name', 'email', 'password'] as const

export const userHandlers: RequestHandler[] = [
  http.get(`${API}/users/:id`, () => HttpResponse.json(db.user)),
  http.put(`${API}/users/:id/:field`, async ({ params, request }) => {
    const field = USER_FIELDS.find((item) => item === params.field)
    if (!field) return errorBody(404, `Could not find: ${params.id}`)
    const body = (await request.json()) as Record<string, string>
    if (field === 'email' && body.email === 'repetido@exemplo.com') {
      return errorBody(409, `Email ${body.email} is already registered`)
    }
    if (field !== 'password') db.user = { ...db.user, [field]: body[field] ?? '' }
    return HttpResponse.json(db.user)
  }),
]

export const handlers: RequestHandler[] = [
  ...userHandlers,
  ...paymentHandlers,
  ...authHandlers,
  ...catalogHandlers,
  ...cartHandlers,
  ...orderHandlers,
]
