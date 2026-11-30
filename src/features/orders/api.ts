import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { OrderResponse, PageResponse } from '@/shared/api/types'
import { parseInstant } from '@/shared/lib/dates'

export const ORDERS_PAGE_SIZE = 10
const RECENT_WINDOW_MS = 5_000

export async function fetchOrders(page: number): Promise<PageResponse<OrderResponse>> {
  const { data } = await api.get<PageResponse<OrderResponse>>('/orders', {
    params: { page: page - 1, size: ORDERS_PAGE_SIZE },
  })
  return data
}

export async function fetchOrder(id: string): Promise<OrderResponse> {
  const { data } = await api.get<OrderResponse>(`/orders/${id}`)
  return data
}

export async function confirmOrder(id: string): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/orders/${id}/confirm`)
  return data
}

export async function cancelOrder(id: string): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/orders/${id}/cancel`)
  return data
}

export async function findRecentPendingOrder(sinceMs: number): Promise<OrderResponse | null> {
  const { data } = await api.get<PageResponse<OrderResponse>>('/orders', {
    params: { page: 0, size: 1 },
  })
  const newest = data.content[0]
  if (!newest || newest.status !== 'PENDING') return null
  return parseInstant(newest.createdAt).getTime() >= sinceMs - RECENT_WINDOW_MS ? newest : null
}

export function orderKey(id: string) {
  return ['order', id] as const
}

export function orderQuery(id: string) {
  return queryOptions({ queryKey: orderKey(id), queryFn: () => fetchOrder(id) })
}

export function ordersQuery(page: number) {
  return queryOptions({
    queryKey: ['orders', page],
    queryFn: () => fetchOrders(page),
    placeholderData: keepPreviousData,
  })
}
