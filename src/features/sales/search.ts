import { z } from 'zod'

export const salesSearchSchema = z.object({
  de: z.string().optional().catch(undefined),
  ate: z.string().optional().catch(undefined),
})

export type SalesSearch = z.infer<typeof salesSearchSchema>
