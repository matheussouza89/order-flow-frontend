import type {
  CartItemResponse,
  IsoDate,
  NotificationResponse,
  OrderResponse,
  OrderStatus,
  PaymentResponse,
  ProductResponse,
  TopProductResponse,
  UserResponse,
} from '@/shared/api/types'
import { products } from './data/products'

type CartLine = { productId: string; quantity: number }

function defaultUser(): UserResponse {
  return {
    id: 'cliente-1',
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    createdAt: '2026-11-01T12:00:00Z',
    updatedAt: '2026-11-01T12:00:00Z',
  }
}

function catalog(): ProductResponse[] {
  return products.map((product) => ({ ...product }))
}

export const db = {
  cart: [] as CartLine[],
  orders: [] as OrderResponse[],
  payments: [] as PaymentResponse[],
  user: defaultUser(),
  products: catalog(),
  dailySales: {} as Record<IsoDate, number>,
  topProducts: [] as TopProductResponse[],
  notifications: [] as NotificationResponse[],
  contactsToImport: 0,
}

export function resetDb() {
  db.cart = []
  db.orders = []
  db.payments = []
  db.user = defaultUser()
  db.products = catalog()
  db.dailySales = {}
  db.topProducts = []
  db.notifications = []
  db.contactsToImport = 0
}

function cents(value: number) {
  return Math.round(value * 100) / 100
}

export function cartResponse() {
  const items: CartItemResponse[] = db.cart.flatMap((line) => {
    const product = db.products.find((item) => item.id === line.productId)
    if (!product) return []
    return [
      {
        productId: product.id,
        productName: product.name,
        quantity: line.quantity,
        price: product.price,
        totalPrice: cents(product.price * line.quantity),
      },
    ]
  })
  const total = cents(items.reduce((sum, item) => sum + item.totalPrice, 0))
  return { id: 'cliente-1', items, total }
}

let sequence = 0

export function createOrder(
  lines: { productId: string; quantity: number; unitPrice?: number }[],
  status: OrderStatus = 'PENDING',
  createdAt = new Date().toISOString(),
  id?: string,
): OrderResponse {
  sequence += 1
  const items = lines.map((line, index) => {
    const product = db.products.find((item) => item.id === line.productId)
    const unitPrice = line.unitPrice ?? product?.price ?? 0
    return {
      id: `item-${sequence}-${index}`,
      productId: line.productId,
      productName: product?.name ?? 'Produto removido',
      unitPrice,
      quantity: line.quantity,
      subtotal: cents(unitPrice * line.quantity),
    }
  })
  const order: OrderResponse = {
    id: id ?? `${String(sequence).padStart(8, '0')}-7b0d-4c1a-9e2f-51d0a8c4b7e3`,
    status,
    total: cents(items.reduce((sum, item) => sum + item.subtotal, 0)),
    items,
    createdAt,
    updatedAt: createdAt,
  }
  db.orders.unshift(order)
  return order
}

export function updateOrderStatus(id: string, status: OrderStatus): OrderResponse | null {
  const order = db.orders.find((item) => item.id === id)
  if (!order) return null
  order.status = status
  order.updatedAt = new Date().toISOString()
  return order
}
