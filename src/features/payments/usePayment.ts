import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { OrderResponse, PaymentResponse } from '@/shared/api/types'
import { fetchPaymentByOrder } from './api'
import { isSettled, POLL_CEILING_MS, pollDelay } from './schedule'

export type PaymentView =
  'processing' | 'approved' | 'declined' | 'failed' | 'no-answer' | 'unavailable' | 'no-payment'

const SETTLED_VIEWS = { APPROVED: 'approved', DECLINED: 'declined', FAILED: 'failed' } as const

export function usePayment(order: OrderResponse): {
  payment: PaymentResponse | null
  view: PaymentView
  checkAgain: () => void
} {
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [timedOut, setTimedOut] = useState(false)
  const enabled = order.status !== 'PENDING'
  const once = order.status === 'CANCELLED'

  const query = useQuery({
    queryKey: ['payment', order.id, startedAt],
    queryFn: () => fetchPaymentByOrder(order.id),
    enabled,
    refetchInterval: (current) => {
      const data = current.state.data
      if (once || (data && isSettled(data.status))) return false
      return pollDelay(Date.now() - startedAt)
    },
  })

  const payment = query.data ?? null
  const settled = payment !== null && isSettled(payment.status)

  useEffect(() => {
    if (!enabled || once || settled) return
    const timer = setTimeout(() => setTimedOut(true), POLL_CEILING_MS - (Date.now() - startedAt))
    return () => clearTimeout(timer)
  }, [enabled, once, settled, startedAt])

  function view(): PaymentView {
    if (!enabled) return 'no-payment'
    if (payment && payment.status !== 'PENDING') return SETTLED_VIEWS[payment.status]
    if (query.isError && query.data === undefined) return 'unavailable'
    if (once && query.isSuccess && payment === null) return 'no-payment'
    if (timedOut) return 'no-answer'
    return 'processing'
  }

  return {
    payment,
    view: view(),
    checkAgain: () => {
      setTimedOut(false)
      setStartedAt(Date.now())
    },
  }
}
