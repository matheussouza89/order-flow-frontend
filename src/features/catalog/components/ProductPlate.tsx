import { cn } from '@/shared/lib/utils'

type PlateSize = 'card' | 'detail' | 'thumb'

const SIZES: Record<PlateSize, { box: string; text: string }> = {
  card: {
    box: 'size-24 rounded-control sm:h-24 sm:w-full sm:rounded-none sm:border-b sm:border-line',
    text: 'text-xl sm:text-[28px]',
  },
  detail: {
    box: 'plate-wide min-h-44 rounded-box border border-line lg:min-h-75',
    text: 'text-5xl lg:text-[64px]',
  },
  thumb: { box: 'plate-fine size-12 rounded-control', text: 'text-lg' },
}

export function ProductPlate({ name, size }: { name: string; size: PlateSize }) {
  const word = name.trim().split(/\s+/)[0] ?? name
  const label = size === 'thumb' ? word.charAt(0) : word
  return (
    <div
      aria-hidden="true"
      data-testid="quadro"
      className={cn(
        'plate flex shrink-0 items-end overflow-hidden px-2 pb-1.5 sm:px-3 sm:pb-2',
        SIZES[size].box,
      )}
    >
      <span className={cn('font-cond leading-[0.9] font-bold text-accent', SIZES[size].text)}>
        {label}
      </span>
    </div>
  )
}
