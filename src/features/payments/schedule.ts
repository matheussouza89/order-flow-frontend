import type { PaymentStatus } from '@/shared/api/types'

export const POLL_CEILING_MS = 60_000
const FAST_PHASE_MS = 15_000

export function pollDelay(elapsedMs: number): number | false {
  if (elapsedMs < FAST_PHASE_MS) return 1000
  if (elapsedMs < POLL_CEILING_MS) return 3000
  return false
}

export function isSettled(status: PaymentStatus): boolean {
  return status === 'APPROVED' || status === 'DECLINED' || status === 'FAILED'
}
