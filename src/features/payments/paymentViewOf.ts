import type { PaymentResponse } from '@/shared/api/types'

export type PaymentView =
  'processing' | 'approved' | 'declined' | 'failed' | 'no-answer' | 'unavailable' | 'no-payment'

const SETTLED_VIEWS = { APPROVED: 'approved', DECLINED: 'declined', FAILED: 'failed' } as const

export function paymentViewOf(payment: PaymentResponse | null): PaymentView {
  if (!payment || payment.status === 'PENDING') return 'processing'
  return SETTLED_VIEWS[payment.status]
}
