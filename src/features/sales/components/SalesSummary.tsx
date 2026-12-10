import type { ReactNode } from 'react'
import { formatShortDate } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import type { SalesSummary as Summary } from '../summary'

type SalesSummaryProps = { summary: Summary; days: number }

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="grid content-start gap-1 rounded-box border border-line bg-surface px-4 py-3">
      <span className="text-sm text-muted">{label}</span>
      {children}
    </li>
  )
}

const valueClass = 'num font-cond text-[26px] leading-tight font-bold'

export function SalesSummary({ summary, days }: SalesSummaryProps) {
  return (
    <ul aria-label="Resumo do período" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Figure label="Total no período">
        <span className={valueClass}>{formatMoney(summary.total)}</span>
      </Figure>
      <Figure label="Dias com venda">
        <span className={valueClass}>{`${summary.daysWithSales} de ${days}`}</span>
      </Figure>
      <Figure label="Melhor dia">
        {summary.bestDay ? (
          <>
            <span className={valueClass}>{formatShortDate(summary.bestDay.date)}</span>
            <span className="num text-sm">{formatMoney(summary.bestDay.total)}</span>
          </>
        ) : (
          <span className={valueClass}>Nenhum</span>
        )}
      </Figure>
    </ul>
  )
}
