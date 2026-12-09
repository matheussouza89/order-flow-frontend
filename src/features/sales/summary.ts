import type { DailySalesResponse } from '@/shared/api/types'

export type SalesSummary = {
  total: number
  daysWithSales: number
  bestDay: DailySalesResponse | null
}

function beats(day: DailySalesResponse, best: DailySalesResponse | null): boolean {
  if (!best) return true
  return day.total > best.total || (day.total === best.total && day.date > best.date)
}

export function salesSummary(days: DailySalesResponse[]): SalesSummary {
  let cents = 0
  let daysWithSales = 0
  let bestDay: DailySalesResponse | null = null
  for (const day of days) {
    cents += Math.round(day.total * 100)
    if (day.total > 0) {
      daysWithSales += 1
      if (beats(day, bestDay)) bestDay = day
    }
  }
  return { total: cents / 100, daysWithSales, bestDay }
}
