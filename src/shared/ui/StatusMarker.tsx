import type { CSSProperties } from 'react'
import { cn } from '@/shared/lib/utils'
import type { StatusColor } from './status'

type StatusMarkerProps = {
  color: StatusColor
  label: string
  hollow?: boolean
  spinning?: boolean
  className?: string
}

export function StatusMarker({
  color,
  label,
  hollow = false,
  spinning = false,
  className,
}: StatusMarkerProps) {
  const style = { '--mark': `var(--status-${color})` } as CSSProperties
  const mark = spinning ? 'spinning' : hollow ? 'hollow' : 'solid'
  return (
    <span
      className={cn('inline-flex items-center gap-2 font-medium whitespace-nowrap', className)}
      style={style}
    >
      <span
        aria-hidden="true"
        data-mark={mark}
        className={cn(
          'inline-block size-2.5 shrink-0',
          mark === 'solid' && 'bg-[var(--mark)]',
          mark === 'hollow' && 'shadow-[inset_0_0_0_2px_var(--mark)]',
          mark === 'spinning' &&
            'border-2 border-warning-line border-t-[var(--mark)] border-r-[var(--mark)] animate-[turn_1s_linear_infinite]',
        )}
      />
      {label}
    </span>
  )
}
