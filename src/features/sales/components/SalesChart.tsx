import { useEffect, useRef, useState, type RefObject } from 'react'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { DailySalesResponse } from '@/shared/api/types'
import { formatShortDate } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'

type SalesChartProps = { days: DailySalesResponse[]; width?: number }

type BarShape = {
  x?: number
  y?: number
  width?: number
  height?: number
  payload?: DailySalesResponse
}

type TooltipContent = { active?: boolean; payload?: { payload?: DailySalesResponse }[] }

const HEIGHT = 260
const MIN_SLOT = 12
const FALLBACK_WIDTH = 720

const compactMoney = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const axisTick = { fontSize: 13, fill: 'var(--muted)' }

function DayBar({ x = 0, y = 0, width = 0, height = 0, payload }: BarShape) {
  if (!payload) return null
  if (payload.total === 0) {
    return (
      <rect
        data-day={payload.date}
        data-empty=""
        x={x}
        y={y + height - 2}
        width={width}
        height={2}
        fill="var(--line)"
      />
    )
  }
  return (
    <rect data-day={payload.date} x={x} y={y} width={width} height={height} fill="var(--accent)" />
  )
}

function DayTooltip({ active, payload }: TooltipContent) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null
  return (
    <div className="grid gap-0.5 rounded-box border border-line bg-raised px-3 py-2 text-sm shadow-float">
      <span className="text-muted">{formatShortDate(day.date)}</span>
      <span className="num font-semibold">{formatMoney(day.total)}</span>
    </div>
  )
}

function useElementWidth(ref: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

export function SalesChart({ days, width }: SalesChartProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const measured = useElementWidth(scrollRef)
  const chartWidth = width ?? Math.max(measured || FALLBACK_WIDTH, days.length * MIN_SLOT)

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [chartWidth, days])

  return (
    <figure aria-label="Vendas por dia" className="m-0">
      <div ref={scrollRef} className="overflow-x-auto">
        <BarChart
          width={chartWidth}
          height={HEIGHT}
          data={days}
          margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} stroke="var(--line-soft)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
            minTickGap={16}
          />
          <YAxis
            tickFormatter={(value: number) => compactMoney.format(value)}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip cursor={{ fill: 'var(--accent-soft)' }} content={<DayTooltip />} />
          <Bar dataKey="total" isAnimationActive={false} shape={<DayBar />} />
        </BarChart>
      </div>
    </figure>
  )
}
