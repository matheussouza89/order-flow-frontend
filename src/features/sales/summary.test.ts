import { describe, expect, it } from 'vitest'
import { salesSummary } from './summary'

const DATES = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']

function days(totals: number[]) {
  return totals.map((total, index) => ({ date: DATES[index]!, total }))
}

describe('salesSummary', () => {
  it('soma em centavos, conta os dias com venda e desempata pelo dia mais recente', () => {
    expect(salesSummary(days([0, 100.1, 200.2, 200.2]))).toEqual({
      total: 500.5,
      daysWithSales: 3,
      bestDay: { date: '2026-11-04', total: 200.2 },
    })
  })

  it('sem venda, não há melhor dia', () => {
    expect(salesSummary(days([0, 0, 0, 0]))).toEqual({ total: 0, daysWithSales: 0, bestDay: null })
  })
})
