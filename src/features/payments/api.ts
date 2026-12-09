import { queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import { toApiFailure } from '@/shared/api/failure'
import type { PaymentResponse } from '@/shared/api/types'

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

export function paymentSnapshotQuery(orderId: string) {
  return queryOptions({
    queryKey: ['payment-snapshot', orderId],
    queryFn: () => fetchPaymentByOrder(orderId),
    staleTime: 0,
  })
}
