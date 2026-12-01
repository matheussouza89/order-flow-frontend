import type {
  NotificationResponse,
  NotificationState,
  OrderStatus,
  PaymentStatus,
} from '@/shared/api/types'
import { addDays, todayInSaoPaulo } from '@/shared/lib/dates'
import { createOrder, db } from './db'

export const DEMO_ORDERS = {
  approved: '3f2a9c41-5b1e-4d7a-9c3e-1a2b3c4d5e01',
  declined: '8c1d4e72-0a9f-4b3c-8e2d-1a2b3c4d5e02',
  failed: 'b47e2a90-6c1d-4f8e-a3b2-1a2b3c4d5e03',
  noPayment: '5d9f0b3e-2c7a-4e1d-b6f4-1a2b3c4d5e04',
  shipped: 'e2a7c816-9d3b-4a5f-8c1e-1a2b3c4d5e05',
  pending: '7b3e1f5a-4d8c-4b2e-9a6d-1a2b3c4d5e06',
  delivered: 'c90d2e4b-1f6a-4c3d-8b7e-1a2b3c4d5e07',
  cancelled: '1e6b8d2f-7a4c-4e9b-a5d3-1a2b3c4d5e08',
} as const

const PAYMENT_REASON: Partial<Record<PaymentStatus, string>> = {
  DECLINED: 'insufficient_funds',
  FAILED: 'Gateway timeout',
}

const SALES_PATTERN = [0, 1849.8, 769.8, 0, 2389.6, 1599, 459.8, 0, 3120.5, 899.7]

const TOP_PRODUCTS = [
  ['Mouse sem fio', 42],
  ['Teclado mecânico TKL', 31],
  ['Mousepad estendido', 27],
  ['Headset USB', 18],
  ['Monitor 27" 165 Hz', 9],
] as const

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString()
}

function demoOrder(id: string, status: OrderStatus, hours: number, payment?: PaymentStatus) {
  const products = db.products
  const first = products[hours % products.length]
  const second = products[(hours + 3) % products.length]
  const lines = [first, second].flatMap((product, index) =>
    product ? [{ productId: product.id, quantity: index + 1 }] : [],
  )
  const order = createOrder(lines, status, hoursAgo(hours), id)
  if (payment) {
    db.payments.push({
      id: `pagamento-${id}`,
      orderId: id,
      amount: order.total,
      status: payment,
      gatewayReference: payment === 'APPROVED' ? 'ch_abc123def456' : null,
      reason: PAYMENT_REASON[payment] ?? null,
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
    })
  }
}

function demoNotification(
  index: number,
  state: NotificationState,
  orderId: string,
): NotificationResponse {
  const failing = state === 'FAILED' || state === 'PENDING'
  return {
    id: `aviso-${index}`,
    orderId,
    orderStatus: 'CONFIRMED',
    state,
    attempts: state === 'FAILED' ? 5 : failing ? 2 : 1,
    lastError: failing ? 'MailSendException: Connection refused: smtp:1025' : null,
    updatedAt: hoursAgo(index * 3 + 1),
  }
}

export function seedDemo() {
  demoOrder(DEMO_ORDERS.cancelled, 'CANCELLED', 200, 'APPROVED')
  demoOrder(DEMO_ORDERS.delivered, 'DELIVERED', 150, 'APPROVED')
  demoOrder(DEMO_ORDERS.shipped, 'SHIPPED', 60, 'APPROVED')
  demoOrder(DEMO_ORDERS.noPayment, 'CONFIRMED', 30)
  demoOrder(DEMO_ORDERS.failed, 'CONFIRMED', 20, 'FAILED')
  demoOrder(DEMO_ORDERS.declined, 'CONFIRMED', 10, 'DECLINED')
  demoOrder(DEMO_ORDERS.approved, 'CONFIRMED', 5, 'APPROVED')
  demoOrder(DEMO_ORDERS.pending, 'PENDING', 1)

  const today = todayInSaoPaulo()
  for (let day = 0; day < 30; day += 1) {
    db.dailySales[addDays(today, -day)] = SALES_PATTERN[day % SALES_PATTERN.length] ?? 0
  }

  db.topProducts = TOP_PRODUCTS.map(([name, quantity]) => {
    const product = db.products.find((item) => item.name === name)
    return { productId: product?.id ?? name, productName: name, quantity }
  })

  const states: NotificationState[] = ['FAILED', 'FAILED', 'PENDING', 'SENT', 'SENT', 'SENT']
  db.notifications = [
    ...states.map((state, index) =>
      demoNotification(index, state, Object.values(DEMO_ORDERS)[index] ?? DEMO_ORDERS.approved),
    ),
    demoNotification(6, 'NO_RECIPIENT', DEMO_ORDERS.delivered),
    demoNotification(7, 'SUPERSEDED', DEMO_ORDERS.cancelled),
  ]
  db.contactsToImport = 3
}
