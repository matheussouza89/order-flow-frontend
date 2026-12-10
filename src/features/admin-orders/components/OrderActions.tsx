import { useId } from 'react'
import type { PaymentView } from '@/features/payments'
import type { OrderResponse } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { useAdminOrderAction } from '../hooks/useAdminOrderAction'
import { shipGate } from '../rules'

type OrderActionsProps = {
  order: OrderResponse
  payment: PaymentView | 'loading'
  inRow?: boolean
}

export function OrderActions({ order, payment, inRow = false }: OrderActionsProps) {
  const reasonId = useId()
  const action = useAdminOrderAction(order, order.status === 'SHIPPED' ? 'deliver' : 'ship')
  const gate = shipGate(order, payment)
  const variant = inRow ? 'secondary' : 'primary'

  function button() {
    if (order.status === 'CONFIRMED') {
      return (
        <Button
          variant={variant}
          size="sm"
          disabled={!gate.allowed || action.settling}
          pending={action.pending}
          aria-describedby={gate.reason ? reasonId : undefined}
          onClick={() => action.run()}
        >
          Marcar enviado
        </Button>
      )
    }
    if (order.status === 'SHIPPED') {
      return (
        <Button
          variant={variant}
          size="sm"
          disabled={action.settling}
          pending={action.pending}
          onClick={() => action.run()}
        >
          Marcar entregue
        </Button>
      )
    }
    return null
  }

  const content = button()
  if (!content && !action.notice) return null

  return (
    <div className="grid justify-items-start gap-1 sm:justify-items-end">
      {content}
      {gate.reason && (
        <p id={reasonId} className="text-xs text-muted">
          {gate.reason}
        </p>
      )}
      {action.notice && (
        <p role="status" className="max-w-64 text-sm text-warning-text sm:text-right">
          {action.notice}
        </p>
      )}
    </div>
  )
}
