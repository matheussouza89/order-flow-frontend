import { z } from 'zod'
import type { IsoDate } from '@/shared/api/types'
import { addDays, daysInclusive, isIsoDate } from '@/shared/lib/dates'

export const MAX_PERIOD_DAYS = 366
const DEFAULT_PERIOD_DAYS = 30

export const salesSearchSchema = z.object({
  de: z.string().optional().catch(undefined),
  ate: z.string().optional().catch(undefined),
})

export type SalesSearch = z.infer<typeof salesSearchSchema>

export type Period = { from: IsoDate; to: IsoDate }

export function resolvePeriod(search: SalesSearch, today: IsoDate): Period {
  const { de, ate } = search
  if (isIsoDate(de) && isIsoDate(ate) && de <= ate && daysInclusive(de, ate) <= MAX_PERIOD_DAYS) {
    return { from: de, to: ate }
  }
  return { from: addDays(today, -(DEFAULT_PERIOD_DAYS - 1)), to: today }
}

export function periodErrors(from: string, to: string): { de?: string; ate?: string } {
  const errors: { de?: string; ate?: string } = {}
  if (!from) errors.de = 'Informe a data de início.'
  if (!to) errors.ate = 'Informe a data de fim.'
  if (from && to) {
    if (from > to) errors.de = 'O início precisa ser até o fim.'
    else if (daysInclusive(from, to) > MAX_PERIOD_DAYS) {
      errors.ate = `Escolha um período de até ${MAX_PERIOD_DAYS} dias.`
    }
  }
  return errors
}
