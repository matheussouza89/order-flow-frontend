import { describe, expect, it } from 'vitest'
import type { OrderResponse, OrderStatus, PaymentResponse, PaymentStatus } from '@/shared/api/types'
import { canCustomerCancel } from './rules'

function order(status: OrderStatus): OrderResponse {
  return { id: 'o', status, total: 1, items: [], createdAt: '', updatedAt: '' }
}

function payment(status: PaymentStatus): PaymentResponse {
  return {
    id: 'p',
    orderId: 'o',
    amount: 1,
    status,
    gatewayReference: null,
    reason: null,
    createdAt: '',
    updatedAt: '',
  }
}

describe('canCustomerCancel', () => {
  it('permite pedido pendente', () => {
    expect(canCustomerCancel(order('PENDING'), null)).toBe(true)
  })

  it('permite confirmado com pagamento recusado, porque nada foi cobrado', () => {
    expect(canCustomerCancel(order('CONFIRMED'), payment('DECLINED'))).toBe(true)
  })

  it.each([null, payment('PENDING'), payment('APPROVED'), payment('FAILED')])(
    'não permite confirmado com pagamento %o',
    (value) => {
      expect(canCustomerCancel(order('CONFIRMED'), value)).toBe(false)
    },
  )

  it.each(['SHIPPED', 'DELIVERED', 'CANCELLED'] as const)('não permite %s', (status) => {
    expect(canCustomerCancel(order(status), payment('DECLINED'))).toBe(false)
  })
})
