import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { OrderResponse, PageResponse } from '@/shared/api/types'
import { ADMIN_PAGE_SIZE } from '@/shared/lib/pageSearch'
import type { AdminOrderSort, AdminOrdersSearch } from './schemas'

const SORTS: Record<AdminOrderSort, string[]> = {
  recentes: ['createdAt,desc', 'id,asc'],
  status: ['status,asc', 'createdAt,desc', 'id,asc'],
}

export async function fetchAdminOrders(
  search: AdminOrdersSearch,
): Promise<PageResponse<OrderResponse>> {
  const { data } = await api.get<PageResponse<OrderResponse>>('/orders', {
    params: { page: search.page - 1, size: ADMIN_PAGE_SIZE, sort: SORTS[search.ordem] },
  })
  return data
}

export function adminOrdersQuery(search: AdminOrdersSearch) {
  return queryOptions({
    queryKey: ['orders', 'admin', search.page, search.ordem],
    queryFn: () => fetchAdminOrders(search),
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  })
}

export async function shipOrder(id: string): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/orders/${id}/ship`)
  return data
}

export async function deliverOrder(id: string): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/orders/${id}/deliver`)
  return data
}
