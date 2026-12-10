import { useQueries } from '@tanstack/react-query'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui/Button'
import { notificationStatusView } from '@/shared/ui/status'
import { notificationCountQuery } from '../api'
import { NOTIFICATION_SLUG_LIST, NOTIFICATION_SLUGS, type NotificationSlug } from '../schemas'

type StateButtonsProps = { current: NotificationSlug; onChange: (slug: NotificationSlug) => void }

export function StateButtons({ current, onChange }: StateButtonsProps) {
  const counts = useQueries({
    queries: NOTIFICATION_SLUG_LIST.map((slug) => notificationCountQuery(NOTIFICATION_SLUGS[slug])),
  })

  return (
    <div role="group" aria-label="Estado" className="flex flex-wrap gap-2">
      {NOTIFICATION_SLUG_LIST.map((slug, index) => {
        const pressed = slug === current
        const count = counts[index]?.data
        const label = notificationStatusView(NOTIFICATION_SLUGS[slug]).label
        return (
          <button
            key={slug}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(slug)}
            className={cn(
              buttonVariants({ size: 'sm' }),
              pressed && 'border-accent bg-accent-soft text-ink',
            )}
          >
            <span>
              {label}
              {count !== undefined && (
                <>
                  {' '}
                  <span className="num font-semibold">{count}</span>
                </>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
