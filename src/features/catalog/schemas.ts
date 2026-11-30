import { z } from 'zod'

export const CATALOG_PAGE_SIZE = 12

export const CATALOG_SORTS = ['novos', 'menor-preco', 'maior-preco', 'nome'] as const
export type CatalogSort = (typeof CATALOG_SORTS)[number]

export const SORT_LABELS: Record<CatalogSort, string> = {
  novos: 'Mais novos',
  'menor-preco': 'Menor preço',
  'maior-preco': 'Maior preço',
  nome: 'Nome, de A a Z',
}

const SORT_PARAMS: Record<CatalogSort, string[]> = {
  novos: ['createdAt,desc', 'id,asc'],
  'menor-preco': ['price,asc', 'id,asc'],
  'maior-preco': ['price,desc', 'id,asc'],
  nome: ['name,asc', 'id,asc'],
}

export const catalogSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1).default(1),
  sort: z.enum(CATALOG_SORTS).catch('novos').default('novos'),
})

export type CatalogSearch = z.infer<typeof catalogSearchSchema>

export const CATALOG_SEARCH_DEFAULTS: CatalogSearch = { page: 1, sort: 'novos' }

export function sortParams(sort: CatalogSort): string[] {
  return SORT_PARAMS[sort]
}
