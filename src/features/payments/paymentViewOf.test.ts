import { describe, expect, it } from 'vitest'
import type { PaymentResponse, PaymentStatus } from '@/shared/api/types'
import { paymentViewOf } from './paymentViewOf'

function payment(status: PaymentStatus): PaymentResponse {
  return {
    id: 'p',
    orderId: 'o',
    amount: 10,
    status,
    gatewayReference: null,
    reason: null,
    createdAt: '2026-11-18T17:32:00Z',
    updatedAt: '2026-11-18T17:32:00Z',
  }
}

describe('paymentViewOf', () => {
  it('sem pagamento ainda, está processando', () => {
    expect(paymentViewOf(null)).toBe('processing')
    expect(paymentViewOf(payment('PENDING'))).toBe('processing')
  })

  it.each([
    ['APPROVED', 'approved'],
    ['DECLINED', 'declined'],
    ['FAILED', 'failed'],
  ] as const)('%s vira %s', (status, view) => {
    expect(paymentViewOf(payment(status))).toBe(view)
  })
})
