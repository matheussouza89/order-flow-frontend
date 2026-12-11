import type { IsoDate } from '@/shared/api/types'
import { addDays, daysInclusive, isIsoDate } from '@/shared/lib/dates'
import type { SalesSearch } from './search'

export const MAX_PERIOD_DAYS = 366
const DEFAULT_PERIOD_DAYS = 30

export type Period = { from: IsoDate; to: IsoDate }

export function resolvePeriod(search: SalesSearch, today: IsoDate): Period {
  const { de, ate } = search
  if (isIsoDate(de) && isIsoDate(ate) && de <= ate && daysInclusive(de, ate) <= MAX_PERIOD_DAYS) {
    return { from: de, to: ate }
  }
  return { from: addDays(today, -(DEFAULT_PERIOD_DAYS - 1)), to: today }
}

const INVALID_DATE = 'Data inválida. Use dd/mm/aaaa.'

export function periodErrors(
  from: string,
  to: string,
  typed: { de?: string; ate?: string } = {},
): { de?: string; ate?: string } {
  const errors: { de?: string; ate?: string } = {}
  if (!from) errors.de = typed.de ? INVALID_DATE : 'Informe a data de início.'
  if (!to) errors.ate = typed.ate ? INVALID_DATE : 'Informe a data de fim.'
  if (from && to) {
    if (from > to) errors.de = 'O início precisa ser até o fim.'
    else if (daysInclusive(from, to) > MAX_PERIOD_DAYS) {
      errors.ate = `Escolha um período de até ${MAX_PERIOD_DAYS} dias.`
    }
  }
  return errors
}
