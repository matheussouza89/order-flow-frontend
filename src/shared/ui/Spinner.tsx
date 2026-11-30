import { cn } from '@/shared/lib/utils'

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-spinner=""
      className={cn(
        'inline-block size-3 shrink-0 border-2 border-line border-t-current border-r-current animate-[turn_1s_linear_infinite]',
        className,
      )}
    />
  )
}
