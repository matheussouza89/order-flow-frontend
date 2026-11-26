import type { ReactNode } from 'react'
import type { PaymentResponse } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import type { StatusColor } from '@/shared/ui/status'
import { declineText } from '../declineText'
import type { PaymentView } from '../usePayment'

type PaymentBlockProps = {
  view: PaymentView
  payment: PaymentResponse | null
  onCheckAgain: () => void
  cancelAction?: ReactNode
}

type ViewContent = {
  label: string
  color: StatusColor
  hollow?: boolean
  spinning?: boolean
  text?: string
}

function content(view: PaymentView, payment: PaymentResponse | null): ViewContent {
  switch (view) {
    case 'processing':
      return {
        label: 'Processando',
        color: 'processing',
        spinning: true,
        text: 'Atualiza sozinho. Costuma levar alguns segundos.',
      }
    case 'approved':
      return {
        label: 'Aprovado',
        color: 'approved',
        text: payment ? `Pago em ${formatDateTime(payment.updatedAt)}.` : undefined,
      }
    case 'declined':
      return {
        label: 'Recusado',
        color: 'declined',
        text: `O banco recusou a cobrança: ${declineText(payment?.reason ?? null)}. O pedido não foi pago.`,
      }
    case 'failed':
      return {
        label: 'Falhou',
        color: 'failed',
        text: 'Não foi possível concluir o pagamento. Confira o extrato antes de comprar de novo: a cobrança pode ter acontecido.',
      }
    case 'no-answer':
      return {
        label: 'Sem resposta ainda',
        color: 'processing',
        hollow: true,
        text: 'O pedido está confirmado. A resposta do pagamento está demorando mais que o normal.',
      }
    case 'unavailable':
      return {
        label: 'Indisponível agora',
        color: 'pending',
        hollow: true,
        text: 'Não deu para consultar o pagamento. O pedido continua confirmado.',
      }
    case 'no-payment':
      return { label: 'Sem pagamento', color: 'cancelled', hollow: true }
  }
}

export function PaymentBlock({ view, payment, onCheckAgain, cancelAction }: PaymentBlockProps) {
  const { text, ...marker } = content(view, payment)
  return (
    <section
      aria-label="Pagamento"
      aria-live="polite"
      className="grid justify-items-start gap-2 rounded-box border border-line bg-surface p-4"
    >
      <h2 className="font-semibold">Pagamento</h2>
      <StatusMarker {...marker} />
      {text && <p className="text-sm text-muted">{text}</p>}
      {view === 'no-answer' && (
        <Button size="sm" onClick={onCheckAgain}>
          Verificar de novo
        </Button>
      )}
      {view === 'unavailable' && (
        <Button size="sm" onClick={onCheckAgain}>
          Tentar de novo
        </Button>
      )}
      {view === 'declined' && cancelAction}
    </section>
  )
}
