import { useEffect, useMemo } from 'react'
import type { OrderResponse } from '@/shared/api/types'
import { shortId } from '@/shared/lib/ids'
import { formatMoney } from '@/shared/lib/money'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/Button'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { orderStatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { showSuccess } from '@/shared/ui/Toaster'
import { useOrderTransition, type TransitionOutcome } from '../hooks/useOrderTransition'
import { comparePrices, readPriceSnapshot } from '../priceSnapshot'
import { OrderItems } from './OrderItems'
import { PriceChangeNote } from './PriceChangeNote'

const NOTHING_CHARGED = 'Nada foi cobrado ainda. A cobrança começa quando você confirma.'

const CONFIRM_NOTES: Partial<
  Record<TransitionOutcome, { tone: 'warning' | 'danger'; text: string }>
> = {
  'still-pending': {
    tone: 'warning',
    text: 'A confirmação não chegou. Conferimos: o pedido continua pendente, e nada foi cobrado. Você pode confirmar de novo.',
  },
  failed: { tone: 'danger', text: 'Não deu para confirmar agora. Tente de novo em instantes.' },
}

const CANCEL_NOTES: Partial<
  Record<TransitionOutcome, { tone: 'warning' | 'danger'; text: string }>
> = {
  'still-pending': {
    tone: 'warning',
    text: 'O cancelamento não chegou. Conferimos: o pedido continua pendente. Você pode cancelar de novo.',
  },
  failed: { tone: 'danger', text: 'Não deu para cancelar agora. Tente de novo em instantes.' },
}

type ReviewViewProps = { order: OrderResponse; onNotice: (text: string) => void }

export function ReviewView({ order, onNotice }: ReviewViewProps) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const confirm = useOrderTransition(order.id, 'confirm')
  const cancel = useOrderTransition(order.id, 'cancel')
  const snapshot = useMemo(() => readPriceSnapshot(order.id), [order.id])
  const change = snapshot ? comparePrices(order, snapshot) : null
  const previousPrices = Object.fromEntries(
    (change?.items ?? []).map((item) => [item.productId, item.before]),
  )
  const busy = confirm.pending || cancel.pending

  useEffect(() => {
    if (confirm.outcome === 'already-confirmed') {
      onNotice(
        'A resposta demorou, mas o pedido foi confirmado. O pagamento já está sendo processado.',
      )
    }
  }, [confirm.outcome, onNotice])

  useEffect(() => {
    if (cancel.outcome === 'done' || cancel.outcome === 'already-cancelled') {
      showSuccess('Pedido cancelado')
    }
  }, [cancel.outcome])

  const notes = [
    confirm.outcome ? CONFIRM_NOTES[confirm.outcome] : undefined,
    cancel.outcome ? CANCEL_NOTES[cancel.outcome] : undefined,
  ].filter((note) => note !== undefined)

  const confirmButton = (
    <Button variant="primary" block pending={confirm.pending} disabled={busy} onClick={confirm.run}>
      Confirmar compra
    </Button>
  )
  const cancelButton = (
    <Button variant="danger" block pending={cancel.pending} disabled={busy} onClick={cancel.run}>
      Cancelar pedido
    </Button>
  )
  const status = orderStatusView(order.status)

  return (
    <div className={cn(mobile && 'pb-36')}>
      <PageHeader
        title="Revise e confirme"
        subtitle={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm text-ink">Pedido {shortId(order.id)}</span>
            <StatusMarker {...status} />
          </span>
        }
      />
      <div className="grid gap-4">
        {change && <PriceChangeNote change={change} />}
        {notes.map((note) => (
          <Note key={note.text} tone={note.tone}>
            {note.text}
          </Note>
        ))}
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_288px]">
          <OrderItems order={order} previousPrices={previousPrices} />
          <div
            data-testid="barra-confirmar"
            data-fixed={mobile ? 'true' : 'false'}
            className={cn(
              'grid content-start gap-3 bg-surface',
              mobile
                ? 'fixed inset-x-0 bottom-0 z-20 border-t border-line px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#10213f14]'
                : 'rounded-box border border-line p-4',
            )}
          >
            <div className="flex items-baseline justify-between">
              <span className="font-medium">Total</span>
              <span data-testid="total-pedido" className="num font-cond text-2xl font-bold">
                {formatMoney(order.total)}
              </span>
            </div>
            {!mobile && <p className="text-sm text-muted">{NOTHING_CHARGED}</p>}
            {confirmButton}
            {!mobile && cancelButton}
          </div>
        </div>
        {mobile && (
          <>
            <p className="text-sm text-muted">{NOTHING_CHARGED}</p>
            {cancelButton}
          </>
        )}
      </div>
    </div>
  )
}
