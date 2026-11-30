import type { OrderResponse, PaymentResponse } from '@/shared/api/types'

export function canCustomerCancel(order: OrderResponse, payment: PaymentResponse | null): boolean {
  if (order.status === 'PENDING') return true
  return order.status === 'CONFIRMED' && payment?.status === 'DECLINED'
}
