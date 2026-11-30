import { cn } from '@/shared/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block rounded-[2px] bg-line-soft animate-[skeleton-pulse_1.6s_ease-in-out_infinite]',
        className,
      )}
    />
  )
}
