import { cloneElement, useId, type ReactElement } from 'react'
import { cn } from '@/shared/lib/utils'

type ControlProps = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
}

type FieldProps = {
  label: string
  hint?: string
  error?: string
  counter?: string
  className?: string
  children: ReactElement<ControlProps>
}

export const controlClass = cn(
  'h-11 w-full min-w-0 rounded-control border border-line bg-surface px-3 text-base text-ink',
  'aria-[invalid=true]:border-danger-mark disabled:bg-bg disabled:text-disabled',
)

export function Field({ label, hint, error, counter, className, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-dica`
  const errorId = `${id}-erro`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ')
  const control = cloneElement(children, {
    id,
    'aria-describedby': describedBy || undefined,
    'aria-invalid': error ? true : undefined,
  })
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {control}
      {error && (
        <span
          id={errorId}
          className="flex items-start gap-2 text-sm text-danger-mark before:mt-[7px] before:size-2 before:shrink-0 before:bg-danger-mark before:content-['']"
        >
          {error}
        </span>
      )}
      {hint && (
        <span id={hintId} className="text-sm text-muted">
          {hint}
        </span>
      )}
      {counter && <span className="num justify-self-end text-[13px] text-muted">{counter}</span>}
    </div>
  )
}
