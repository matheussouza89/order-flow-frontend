import { keepPreviousData, queryOptions, type QueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { PageResponse, ProductRequest, ProductResponse } from '@/shared/api/types'
import { ADMIN_PAGE_SIZE } from '@/shared/lib/pageSearch'

export async function fetchAdminProducts(page: number): Promise<PageResponse<ProductResponse>> {
  const { data } = await api.get<PageResponse<ProductResponse>>('/products', {
    params: { page: page - 1, size: ADMIN_PAGE_SIZE, sort: ['createdAt,desc', 'id,asc'] },
  })
  return data
}

export function adminProductsQuery(page: number) {
  return queryOptions({
    queryKey: ['products', 'admin', page],
    queryFn: () => fetchAdminProducts(page),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}

export async function createProduct(input: ProductRequest): Promise<ProductResponse> {
  const { data } = await api.post<ProductResponse>('/products', input)
  return data
}

export async function updateProduct(id: string, input: ProductRequest): Promise<ProductResponse> {
  const { data } = await api.put<ProductResponse>(`/products/${id}`, input)
  return data
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/products/${id}`)
}

export function refreshProducts(queryClient: QueryClient, id?: string) {
  void queryClient.invalidateQueries({ queryKey: ['products'] })
  if (id) void queryClient.invalidateQueries({ queryKey: ['product', id] })
}
