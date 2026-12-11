import { describe, expect, it } from 'vitest'
import type {
  DailySalesResponse,
  NotificationResponse,
  OrderResponse,
  PageResponse,
  ProductResponse,
} from '@/shared/api/types'
import { products } from './data/products'
import { createOrder, db } from './db'
import { API } from './handlers'

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? (JSON.parse(text) as unknown) : null }
}

function notification(
  id: string,
  state: NotificationResponse['state'],
  updatedAt: string,
): NotificationResponse {
  return {
    id,
    orderId: `pedido-${id}`,
    orderStatus: 'CONFIRMED',
    state,
    attempts: 1,
    lastError: null,
    updatedAt,
  }
}

describe('sessão', () => {
  it.each([
    ['refresh-admin', 'admin', 'ADMIN'],
    ['refresh-cliente-1', 'cliente-1', 'USER'],
  ])('o refresh %s volta com o papel de quem entrou', async (refreshToken, sub, role) => {
    const { body } = await call('POST', '/auth/refresh', { refreshToken })
    const encoded = (body as { token: string }).token.split('.')[1] ?? ''
    const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))) as unknown
    expect(payload).toMatchObject({ sub, roles: [role] })
  })
})

describe('produtos do admin', () => {
  it('POST com nome vazio responde 400 e para no primeiro erro', async () => {
    const result = await call('POST', '/products', {
      name: '   ',
      description: 'x'.repeat(1001),
      price: 0,
    })
    expect(result).toEqual({
      status: 400,
      body: expect.objectContaining({ errors: { name: 'Product name cannot be empty' } }),
    })
  })

  it('POST válido cria o produto que o catálogo passa a mostrar', async () => {
    const created = await call('POST', '/products', {
      name: 'Produto novo',
      description: null,
      price: 123.45,
    })
    expect(created.status).toBe(201)
    const id = (created.body as ProductResponse).id
    const found = await call('GET', `/products/${id}`)
    expect(found.body).toMatchObject({ name: 'Produto novo', price: 123.45 })
  })

  it('PUT de um produto que não existe responde 404 antes de validar', async () => {
    const result = await call('PUT', '/products/nao-existe', { name: '', price: 0 })
    expect(result.status).toBe(404)
  })

  it('PUT troca os três campos, e descrição ausente vira null', async () => {
    const product = products[0]!
    const result = await call('PUT', `/products/${product.id}`, { name: 'Mouse', price: 199.9 })
    expect(result.body).toMatchObject({ name: 'Mouse', description: null, price: 199.9 })
  })

  it('DELETE tira o produto do catálogo', async () => {
    const product = products[0]!
    expect((await call('DELETE', `/products/${product.id}`)).status).toBe(204)
    expect((await call('GET', `/products/${product.id}`)).status).toBe(404)
    const page = (await call('GET', '/products?size=100')).body as PageResponse<ProductResponse>
    expect(page.content.some((item) => item.id === product.id)).toBe(false)
    expect(page.totalElements).toBe(products.length - 1)
  })
})

describe('envio e entrega', () => {
  it('só envia pedido confirmado', async () => {
    const pending = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'PENDING')
    expect(await call('POST', `/orders/${pending.id}/ship`)).toEqual({
      status: 409,
      body: expect.objectContaining({ message: 'Only confirmed orders can be shipped' }),
    })
    const confirmed = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
    const shipped = await call('POST', `/orders/${confirmed.id}/ship`)
    expect(shipped.body).toMatchObject({ status: 'SHIPPED' })
  })

  it('só entrega pedido enviado', async () => {
    const confirmed = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
    expect(await call('POST', `/orders/${confirmed.id}/deliver`)).toEqual({
      status: 409,
      body: expect.objectContaining({ message: 'Only shipped orders can be delivered' }),
    })
    const shipped = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'SHIPPED')
    const delivered = await call('POST', `/orders/${shipped.id}/deliver`)
    expect(delivered.body).toMatchObject({ status: 'DELIVERED' })
  })

  it('GET /orders ordena pelo nome do status', async () => {
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'SHIPPED')
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CANCELLED')
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'PENDING')
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
    const page = (
      await call('GET', '/orders?page=0&size=20&sort=status,asc&sort=createdAt,desc&sort=id,asc')
    ).body as PageResponse<OrderResponse>
    expect(page.content.map((order) => order.status)).toEqual([
      'CANCELLED',
      'CONFIRMED',
      'PENDING',
      'SHIPPED',
    ])
  })
})

describe('vendas', () => {
  it('devolve um item por dia, com 0 nos dias sem venda', async () => {
    db.dailySales['2026-11-02'] = 150.5
    const result = await call('GET', '/admin/sales/daily?from=2026-11-01&to=2026-11-03')
    expect(result.body as DailySalesResponse[]).toEqual([
      { date: '2026-11-01', total: 0 },
      { date: '2026-11-02', total: 150.5 },
      { date: '2026-11-03', total: 0 },
    ])
  })

  it('recusa período acima de 366 dias', async () => {
    const result = await call('GET', '/admin/sales/daily?from=2025-01-01&to=2026-11-30')
    expect(result).toEqual({
      status: 400,
      body: expect.objectContaining({ errors: { to: 'Period cannot exceed 366 days' } }),
    })
  })

  it('recusa início depois do fim', async () => {
    const result = await call('GET', '/admin/sales/daily?from=2026-11-20&to=2026-11-10')
    expect(result.body).toMatchObject({
      errors: { from: 'Start date must not be after end date' },
    })
  })

  it('mais vendidos respeitam o limite', async () => {
    db.topProducts = Array.from({ length: 12 }, (_, index) => ({
      productId: `p-${index}`,
      productName: `Produto ${index}`,
      quantity: 20 - index,
    }))
    const result = await call('GET', '/admin/sales/top-products?limit=10')
    expect(result.body as unknown[]).toHaveLength(10)
  })

  it('refazer devolve quantos pedidos foram regravados', async () => {
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
    expect((await call('POST', '/admin/sales/rebuild')).body).toEqual({ rebuilt: 1 })
  })
})

describe('notificações', () => {
  it('sem state, lista as que falharam', async () => {
    db.notifications = [
      notification('a', 'SENT', '2026-11-19T10:00:00Z'),
      notification('b', 'FAILED', '2026-11-19T08:00:00Z'),
      notification('c', 'FAILED', '2026-11-19T09:00:00Z'),
    ]
    const page = (await call('GET', '/admin/notifications'))
      .body as PageResponse<NotificationResponse>
    expect(page.content.map((item) => item.id)).toEqual(['c', 'b'])
    expect(page.totalElements).toBe(2)
  })

  it('lê um estado por vez e recusa estado desconhecido', async () => {
    db.notifications = [notification('a', 'SENT', '2026-11-19T10:00:00Z')]
    const sent = (await call('GET', '/admin/notifications?state=SENT&size=1'))
      .body as PageResponse<NotificationResponse>
    expect(sent.totalElements).toBe(1)
    expect((await call('GET', '/admin/notifications?state=failed')).status).toBe(400)
  })

  it('importar devolve os contatos copiados', async () => {
    db.contactsToImport = 3
    expect((await call('POST', '/admin/notifications/contacts/import')).body).toEqual({
      imported: 3,
    })
  })
})
