import { z } from 'zod'
import { pageParam } from '@/shared/lib/pageSearch'

export const adminProductsSearchSchema = z.object({ page: pageParam })
