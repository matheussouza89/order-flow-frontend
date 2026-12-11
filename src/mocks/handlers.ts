import { http, HttpResponse, type RequestHandler } from 'msw'
import type {
  NotificationState,
  OrderStatus,
  ProductRequest,
  ProductResponse,
  TokenResponse,
} from '@/shared/api/types'
import { API_URL } from '@/shared/api/client'
import { addDays, daysInclusive, isIsoDate } from '@/shared/lib/dates'
import { cartResponse, createOrder, db, updateOrderStatus } from './db'

export const API = API_URL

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
  http.post(`${API}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as { refreshToken?: string }
    const sub = body.refreshToken?.startsWith('refresh-') ? body.refreshToken.slice(8) : undefined
    return HttpResponse.json(mockTokens(sub, sub === 'admin' ? 'ADMIN' : 'USER'))
  }),
]

function fieldError(field: string, text: string) {
  return errorBody(400, `${field}: ${text}`, { [field]: text })
}

function sortValue(item: unknown, field: string): number | string {
  const value = (item as Record<string, unknown>)[field]
  return typeof value === 'number' ? value : String(value ?? '')
}

function sortBy<T>(items: T[], sorts: string[]): T[] {
  const keys = sorts.map((sort) => {
    const [field = '', direction = 'asc'] = sort.split(',')
    return { field, factor: direction.toLowerCase() === 'desc' ? -1 : 1 }
  })
  return [...items].sort((a, b) => {
    for (const { field, factor } of keys) {
      const left = sortValue(a, field)
      const right = sortValue(b, field)
      if (left < right) return -factor
      if (left > right) return factor
    }
    return 0
  })
}

function pageOf<T>(items: T[], url: URL, defaultSort: string) {
  const page = Number(url.searchParams.get('page') ?? 0)
  const size = Number(url.searchParams.get('size') ?? 20)
  const sorts = url.searchParams.getAll('sort')
  const sorted = sortBy(items, sorts.length > 0 ? sorts : [defaultSort])
  return HttpResponse.json({
    content: sorted.slice(page * size, page * size + size),
    page,
    size,
    totalElements: sorted.length,
    totalPages: Math.ceil(sorted.length / size),
  })
}

export const catalogHandlers: RequestHandler[] = [
  http.get(`${API}/products`, ({ request }) =>
    pageOf(db.products, new URL(request.url), 'createdAt,desc'),
  ),
  http.get(`${API}/products/:id`, ({ params }) => {
    const product = db.products.find((item) => item.id === params.id)
    return product ? HttpResponse.json(product) : errorBody(404, `Could not find: ${params.id}`)
  }),
]

function productError(body: Partial<ProductRequest>) {
  const { name, description, price } = body
  if (typeof name !== 'string' || name.trim() === '') {
    return fieldError('name', 'Product name cannot be empty')
  }
  if (name.length > 150) return fieldError('name', 'Product name cannot exceed 150 characters')
  if (typeof description === 'string' && description.length > 1000) {
    return fieldError('description', 'Product description cannot exceed 1000 characters')
  }
  if (typeof price !== 'number' || price <= 0) {
    return fieldError('price', 'Product price cannot be negative')
  }
  return null
}

function productFrom(body: Partial<ProductRequest>) {
  return { name: body.name ?? '', description: body.description ?? null, price: body.price ?? 0 }
}

export const productAdminHandlers: RequestHandler[] = [
  http.post(`${API}/products`, async ({ request }) => {
    const body = (await request.json()) as Partial<ProductRequest>
    const invalid = productError(body)
    if (invalid) return invalid
    const now = new Date().toISOString()
    const product: ProductResponse = {
      id: crypto.randomUUID(),
      ...productFrom(body),
      createdAt: now,
      updatedAt: now,
    }
    db.products.unshift(product)
    return HttpResponse.json(product, { status: 201 })
  }),
  http.put(`${API}/products/:id`, async ({ params, request }) => {
    const index = db.products.findIndex((item) => item.id === params.id)
    const current = db.products[index]
    if (!current) return errorBody(404, `Could not find: ${params.id}`)
    const body = (await request.json()) as Partial<ProductRequest>
    const invalid = productError(body)
    if (invalid) return invalid
    const product = { ...current, ...productFrom(body), updatedAt: new Date().toISOString() }
    db.products[index] = product
    return HttpResponse.json(product)
  }),
  http.delete(`${API}/products/:id`, ({ params }) => {
    if (!db.products.some((item) => item.id === params.id)) {
      return errorBody(404, `Could not find: ${params.id}`)
    }
    db.products = db.products.filter((item) => item.id !== params.id)
    return new HttpResponse(null, { status: 204 })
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
  ship: { from: ['CONFIRMED'], to: 'SHIPPED', message: 'Only confirmed orders can be shipped' },
  deliver: { from: ['SHIPPED'], to: 'DELIVERED', message: 'Only shipped orders can be delivered' },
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
  http.get(`${API}/orders`, ({ request }) =>
    pageOf(db.orders, new URL(request.url), 'createdAt,desc'),
  ),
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

function dateParam(url: URL, name: 'from' | 'to') {
  const value = url.searchParams.get(name)
  if (value === null) return { error: fieldError(name, `Parameter '${name}' is required`) }
  if (!isIsoDate(value)) {
    return { error: fieldError(name, `Parameter '${name}' has an invalid value`) }
  }
  return { value }
}

export const salesHandlers: RequestHandler[] = [
  http.get(`${API}/admin/sales/daily`, ({ request }) => {
    const url = new URL(request.url)
    const from = dateParam(url, 'from')
    if (from.error) return from.error
    const to = dateParam(url, 'to')
    if (to.error) return to.error
    if (from.value > to.value) return fieldError('from', 'Start date must not be after end date')
    const days = daysInclusive(from.value, to.value)
    if (days > 366) return fieldError('to', 'Period cannot exceed 366 days')
    return HttpResponse.json(
      Array.from({ length: days }, (_, index) => {
        const date = addDays(from.value, index)
        return { date, total: db.dailySales[date] ?? 0 }
      }),
    )
  }),
  http.get(`${API}/admin/sales/top-products`, ({ request }) => {
    const limit = Number(new URL(request.url).searchParams.get('limit') ?? 10)
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return fieldError('limit', 'Limit must be between 1 and 100')
    }
    return HttpResponse.json(db.topProducts.slice(0, limit))
  }),
  http.post(`${API}/admin/sales/rebuild`, () => HttpResponse.json({ rebuilt: db.orders.length })),
]

const NOTIFICATION_STATES: NotificationState[] = [
  'PENDING',
  'SENT',
  'NO_RECIPIENT',
  'FAILED',
  'SUPERSEDED',
]

export const notificationHandlers: RequestHandler[] = [
  http.get(`${API}/admin/notifications`, ({ request }) => {
    const url = new URL(request.url)
    const state = url.searchParams.get('state') ?? 'FAILED'
    if (!NOTIFICATION_STATES.some((item) => item === state)) {
      return fieldError('state', "Parameter 'state' has an invalid value")
    }
    const found = db.notifications.filter((item) => item.state === state)
    return pageOf(found, url, 'updatedAt,desc')
  }),
  http.post(`${API}/admin/notifications/contacts/import`, () =>
    HttpResponse.json({ imported: db.contactsToImport }),
  ),
]

export const handlers: RequestHandler[] = [
  ...userHandlers,
  ...paymentHandlers,
  ...authHandlers,
  ...catalogHandlers,
  ...productAdminHandlers,
  ...cartHandlers,
  ...orderHandlers,
  ...salesHandlers,
  ...notificationHandlers,
]
