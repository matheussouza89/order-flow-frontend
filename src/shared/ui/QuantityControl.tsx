import { cn } from '@/shared/lib/utils'

type QuantityControlProps = {
  value: number
  onChange: (value: number) => void
  label: string
  min?: number
  disabled?: boolean
  className?: string
}

const stepClass =
  'flex h-[42px] w-11 items-center justify-center text-xl leading-none text-accent disabled:cursor-not-allowed disabled:text-disabled'

export function QuantityControl({
  value,
  onChange,
  label,
  min = 1,
  disabled = false,
  className,
}: QuantityControlProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex items-center rounded-control border border-line bg-surface',
        className,
      )}
    >
      <button
        type="button"
        aria-label="Diminuir"
        className={stepClass}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output className="num w-10 border-x border-line text-center leading-[42px]">{value}</output>
      <button
        type="button"
        aria-label="Aumentar"
        className={stepClass}
        disabled={disabled}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
