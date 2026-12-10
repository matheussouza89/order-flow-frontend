import { z } from 'zod'
import { pageParam } from '@/shared/lib/pageSearch'

export const ADMIN_ORDER_SORTS = ['recentes', 'status'] as const

export type AdminOrderSort = (typeof ADMIN_ORDER_SORTS)[number]

export const adminOrdersSearchSchema = z.object({
  page: pageParam,
  ordem: z.enum(ADMIN_ORDER_SORTS).catch('recentes').default('recentes'),
})

export type AdminOrdersSearch = z.infer<typeof adminOrdersSearchSchema>
