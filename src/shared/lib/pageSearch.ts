import { z } from 'zod'

export const ADMIN_PAGE_SIZE = 20

export const pageParam = z.coerce.number().int().min(1).catch(1).default(1)
