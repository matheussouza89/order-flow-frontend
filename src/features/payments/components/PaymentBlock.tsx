import type { ReactNode } from 'react'
import type { PaymentResponse } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import type { StatusColor } from '@/shared/ui/status'
import { declineText } from '../declineText'
import type { PaymentView } from '../paymentViewOf'

type PaymentBlockProps = {
  view: PaymentView
  payment: PaymentResponse | null
  onCheckAgain: () => void
  cancelAction?: ReactNode
  audience?: 'customer' | 'admin'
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

function adminText(view: PaymentView, payment: PaymentResponse | null): string | undefined {
  switch (view) {
    case 'approved':
      return payment?.gatewayReference
        ? `Referência no gateway: ${payment.gatewayReference}.`
        : undefined
    case 'declined':
      return `Motivo: ${declineText(payment?.reason ?? null)}. Nada foi cobrado.`
    case 'failed':
      return 'A cobrança pode ter acontecido: confira no gateway de pagamento antes de cancelar.'
    default:
      return undefined
  }
}

export function PaymentBlock({
  view,
  payment,
  onCheckAgain,
  cancelAction,
  audience = 'customer',
}: PaymentBlockProps) {
  const { text: customerText, ...marker } = content(view, payment)
  const text = (audience === 'admin' && adminText(view, payment)) || customerText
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
