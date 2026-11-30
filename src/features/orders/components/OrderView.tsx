import { useEffect } from 'react'
import { PaymentBlock, usePayment } from '@/features/payments'
import type { OrderResponse } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/dates'
import { shortId } from '@/shared/lib/ids'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Button } from '@/shared/ui/Button'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { orderStatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { showSuccess } from '@/shared/ui/Toaster'
import { useOrderTransition, type TransitionOutcome } from '../hooks/useOrderTransition'
import { canCustomerCancel } from '../rules'
import { OrderItems } from './OrderItems'
import { OrderSteps } from './OrderSteps'

type OrderViewProps = { order: OrderResponse; notice: string | null }

const CANCEL_NOTES: Partial<
  Record<TransitionOutcome, { tone: 'warning' | 'danger'; text: string }>
> = {
  'already-confirmed': {
    tone: 'warning',
    text: 'O cancelamento não chegou. Conferimos: o pedido continua confirmado. Você pode cancelar de novo.',
  },
  failed: { tone: 'danger', text: 'Não deu para cancelar agora. Tente de novo em instantes.' },
}

function CopyOrderNumber({ id }: { id: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      showSuccess('Número copiado')
    } catch {
      return
    }
  }
  return (
    <Button size="sm" onClick={() => void copy()}>
      Copiar número
    </Button>
  )
}

export function OrderView({ order, notice }: OrderViewProps) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const payment = usePayment(order)
  const cancel = useOrderTransition(order.id, 'cancel')
  const cancellable = canCustomerCancel(order, payment.payment)
  const cancelNote = cancel.outcome ? CANCEL_NOTES[cancel.outcome] : undefined

  useEffect(() => {
    if (cancel.outcome === 'done' || cancel.outcome === 'already-cancelled') {
      showSuccess('Pedido cancelado')
    }
  }, [cancel.outcome])

  const paymentBlock = (
    <PaymentBlock
      view={payment.view}
      payment={payment.payment}
      onCheckAgain={payment.checkAgain}
      cancelAction={
        cancellable ? (
          <Button variant="danger" size="sm" pending={cancel.pending} onClick={cancel.run}>
            Cancelar pedido
          </Button>
        ) : undefined
      }
    />
  )
  const explainNoCancel = order.status === 'CONFIRMED' && !cancellable && (
    <p className="text-sm text-muted">Pedidos confirmados não podem ser cancelados pela loja.</p>
  )

  return (
    <>
      <PageHeader
        title={`Pedido ${shortId(order.id)}`}
        subtitle={
          <div className="grid gap-2">
            <span>Feito em {formatDateTime(order.createdAt)}</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm break-all text-ink">{order.id}</span>
              <CopyOrderNumber id={order.id} />
            </div>
          </div>
        }
      />
      <div className="grid gap-4">
        {notice && <Note tone="info">{notice}</Note>}
        {cancelNote && <Note tone={cancelNote.tone}>{cancelNote.text}</Note>}
        {order.status === 'CANCELLED' ? (
          <div className="rounded-box border border-line bg-surface p-4">
            <StatusMarker {...orderStatusView('CANCELLED')} />
          </div>
        ) : (
          <OrderSteps status={order.status} vertical={mobile} />
        )}
        {mobile ? (
          <>
            {paymentBlock}
            <OrderItems order={order} showTotal />
            {explainNoCancel}
          </>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[1fr_288px]">
            <OrderItems order={order} showTotal />
            <div className="grid gap-3">
              {paymentBlock}
              {explainNoCancel}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
