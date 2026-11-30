import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

export type NoteTone = 'info' | 'success' | 'warning' | 'danger'

const TONES: Record<NoteTone, string> = {
  info: 'border-info-line bg-info-bg text-info-text before:bg-info-mark',
  success: 'border-success-line bg-success-bg text-success-text before:bg-success-mark',
  warning: 'border-warning-line bg-warning-bg text-warning-text before:bg-warning-mark',
  danger: 'border-danger-line bg-danger-bg text-danger-text before:bg-danger-mark',
}

type NoteProps = { tone: NoteTone; children: ReactNode; className?: string }

export function Note({ tone, children, className }: NoteProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-box border px-4 py-3 text-[15px]',
        'before:mt-[7px] before:size-2.5 before:shrink-0 before:content-[""]',
        TONES[tone],
        className,
      )}
    >
      <div className="min-w-0">{children}</div>
    </div>
  )
}
