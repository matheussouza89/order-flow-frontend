import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  DailySalesResponse,
  IsoDate,
  RebuildResponse,
  TopProductResponse,
} from '@/shared/api/types'

export const TOP_PRODUCTS_LIMIT = 10

export async function fetchDailySales(from: IsoDate, to: IsoDate): Promise<DailySalesResponse[]> {
  const { data } = await api.get<DailySalesResponse[]>('/admin/sales/daily', {
    params: { from, to },
  })
  return data
}

export async function fetchTopProducts(limit: number): Promise<TopProductResponse[]> {
  const { data } = await api.get<TopProductResponse[]>('/admin/sales/top-products', {
    params: { limit },
  })
  return data
}

export async function rebuildSales(): Promise<RebuildResponse> {
  const { data } = await api.post<RebuildResponse>('/admin/sales/rebuild')
  return data
}

export function dailySalesQuery(from: IsoDate, to: IsoDate) {
  return queryOptions({
    queryKey: ['sales', 'daily', from, to],
    queryFn: () => fetchDailySales(from, to),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}

export function topProductsQuery() {
  return queryOptions({
    queryKey: ['sales', 'top', TOP_PRODUCTS_LIMIT],
    queryFn: () => fetchTopProducts(TOP_PRODUCTS_LIMIT),
    staleTime: 0,
  })
}

export function rebuildText({ rebuilt }: RebuildResponse): string {
  if (rebuilt === 0) return 'Relatório refeito. Nenhum pedido precisou ser regravado.'
  if (rebuilt === 1) return 'Relatório refeito: 1 pedido regravado.'
  return `Relatório refeito: ${rebuilt} pedidos regravados.`
}
