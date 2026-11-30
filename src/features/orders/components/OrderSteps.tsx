import type { OrderStatus } from '@/shared/api/types'
import { cn } from '@/shared/lib/utils'

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PENDING', label: 'Pendente' },
  { status: 'CONFIRMED', label: 'Confirmado' },
  { status: 'SHIPPED', label: 'Enviado' },
  { status: 'DELIVERED', label: 'Entregue' },
]

export function OrderSteps({ status, vertical }: { status: OrderStatus; vertical: boolean }) {
  const current = STEPS.findIndex((step) => step.status === status)
  return (
    <ol
      aria-label="Andamento do pedido"
      data-orientation={vertical ? 'vertical' : 'horizontal'}
      className={cn(
        'grid rounded-box border border-line bg-surface p-4 text-sm text-muted',
        vertical ? 'grid-cols-1 text-[15px]' : 'grid-cols-4',
      )}
    >
      {STEPS.map((step, index) => {
        const done = index <= current
        const last = index === STEPS.length - 1
        return (
          <li
            key={step.status}
            aria-current={index === current ? 'step' : undefined}
            className={cn(
              'relative before:absolute before:size-3 before:border-2 before:content-[""]',
              done
                ? 'font-medium text-ink before:border-accent before:bg-accent'
                : 'before:border-line before:bg-surface',
              vertical
                ? 'pb-3 pl-6 last:pb-0 before:top-1.5 before:left-0'
                : 'pt-5 before:top-0 before:left-0',
              !last && 'after:absolute after:bg-line after:content-[""]',
              !last && index < current && 'after:bg-accent',
              !last &&
                (vertical
                  ? 'after:top-5 after:bottom-0 after:left-[5px] after:w-0.5'
                  : 'after:top-[5px] after:right-1.5 after:left-[18px] after:h-0.5'),
            )}
          >
            {step.label}
          </li>
        )
      })}
    </ol>
  )
}
