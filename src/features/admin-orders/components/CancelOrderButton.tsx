import { useState } from 'react'
import type { PaymentView } from '@/features/payments'
import type { OrderResponse } from '@/shared/api/types'
import { shortId } from '@/shared/lib/ids'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { useAdminOrderAction } from '../hooks/useAdminOrderAction'
import { cancelDescription } from '../rules'

type CancelOrderButtonProps = { order: OrderResponse; payment: PaymentView }

export function CancelOrderButton({ order, payment }: CancelOrderButtonProps) {
  const [open, setOpen] = useState(false)
  const action = useAdminOrderAction(order, 'cancel')
  const cancellable = order.status === 'PENDING' || order.status === 'CONFIRMED'

  if (!cancellable && !action.notice) return null

  return (
    <div className="grid justify-items-start gap-1 sm:justify-items-end">
      {cancellable && (
        <>
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            Cancelar pedido
          </Button>
          <ConfirmDialog
            open={open}
            onOpenChange={setOpen}
            title={`Cancelar o pedido ${shortId(order.id)}?`}
            description={cancelDescription(order, payment)}
            keepLabel="Manter pedido"
            confirmLabel="Cancelar pedido"
            onConfirm={() => action.run(() => setOpen(false))}
            pending={action.pending}
          />
        </>
      )}
      {action.notice && (
        <p role="status" className="max-w-64 text-sm text-warning-text sm:text-right">
          {action.notice}
        </p>
      )}
    </div>
  )
}
