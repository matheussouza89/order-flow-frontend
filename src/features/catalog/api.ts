import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { PageResponse, ProductResponse } from '@/shared/api/types'
import { CATALOG_PAGE_SIZE, sortParams, type CatalogSearch } from './schemas'

export async function fetchProducts({
  page,
  sort,
}: CatalogSearch): Promise<PageResponse<ProductResponse>> {
  const { data } = await api.get<PageResponse<ProductResponse>>('/products', {
    params: { page: page - 1, size: CATALOG_PAGE_SIZE, sort: sortParams(sort) },
  })
  return data
}

export async function fetchProduct(id: string): Promise<ProductResponse> {
  const { data } = await api.get<ProductResponse>(`/products/${id}`)
  return data
}

export function productsQuery(search: CatalogSearch) {
  return queryOptions({
    queryKey: ['products', search.page, search.sort],
    queryFn: () => fetchProducts(search),
    placeholderData: keepPreviousData,
  })
}

export function productQuery(id: string) {
  return queryOptions({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id),
  })
}
