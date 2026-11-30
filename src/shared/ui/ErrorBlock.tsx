import { cn } from '@/shared/lib/utils'
import { Button } from './Button'

type ErrorBlockProps = {
  title: string
  text?: string
  onRetry?: () => void
  prominent?: boolean
  className?: string
}

export function ErrorBlock({
  title,
  text,
  onRetry,
  prominent = false,
  className,
}: ErrorBlockProps) {
  return (
    <div
      role="alert"
      className={cn(
        'grid justify-items-start gap-2 rounded-box border border-line bg-surface',
        prominent ? 'gap-3 px-6 py-8' : 'p-4',
        className,
      )}
    >
      <h2 className={cn('font-semibold', prominent ? 'text-lg' : 'text-base')}>{title}</h2>
      {text && <p className={cn('text-muted', !prominent && 'text-sm')}>{text}</p>}
      {onRetry && (
        <Button
          variant={prominent ? 'primary' : 'secondary'}
          size={prominent ? 'md' : 'sm'}
          onClick={onRetry}
        >
          Tentar de novo
        </Button>
      )}
    </div>
  )
}
