import { queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import { toApiFailure } from '@/shared/api/failure'
import type { PaymentResponse } from '@/shared/api/types'
import { isSettled, POLL_CEILING_MS } from './schedule'

export async function fetchPaymentByOrder(orderId: string): Promise<PaymentResponse | null> {
  try {
    const { data } = await api.get<PaymentResponse>(`/payments/orders/${orderId}`)
    return data
  } catch (error) {
    const failure = toApiFailure(error)
    if (failure.kind === 'http' && failure.status === 404) return null
    throw error
  }
}

const SNAPSHOT_RECHECK_MS = 3000

export function paymentSnapshotQuery(orderId: string) {
  return queryOptions({
    queryKey: ['payment-snapshot', orderId],
    queryFn: () => fetchPaymentByOrder(orderId),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      const { data, dataUpdateCount, errorUpdateCount } = query.state
      if (data && isSettled(data.status)) return false
      const elapsed = (dataUpdateCount + errorUpdateCount) * SNAPSHOT_RECHECK_MS
      return elapsed < POLL_CEILING_MS ? SNAPSHOT_RECHECK_MS : false
    },
  })
}
