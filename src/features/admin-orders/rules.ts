import type { PaymentView } from '@/features/payments'
import type { OrderResponse, OrderStatus } from '@/shared/api/types'
import { orderStatusView } from '@/shared/ui/status'

export type AdminAction = 'ship' | 'deliver' | 'cancel'

export type ShipGate = { allowed: boolean; reason: string | null }

const TARGETS: Record<AdminAction, { status: OrderStatus; done: string }> = {
  ship: { status: 'SHIPPED', done: 'enviado' },
  deliver: { status: 'DELIVERED', done: 'entregue' },
  cancel: { status: 'CANCELLED', done: 'cancelado' },
}

function blocked(reason: string): ShipGate {
  return { allowed: false, reason }
}

export function shipGate(order: OrderResponse, payment: PaymentView | 'loading'): ShipGate {
  if (order.status !== 'CONFIRMED') return { allowed: false, reason: null }
  switch (payment) {
    case 'approved':
      return { allowed: true, reason: null }
    case 'loading':
      return blocked('Consultando o pagamento')
    case 'declined':
    case 'failed':
      return blocked('Pagamento não aprovado')
    case 'unavailable':
      return blocked('Pagamento indisponível agora')
    default:
      return blocked('Liberado quando o pagamento for aprovado')
  }
}

export function cancelDescription(order: OrderResponse, payment: PaymentView): string {
  if (order.status === 'PENDING') return 'Nada foi cobrado.'
  if (payment === 'declined') return 'O pagamento foi recusado: nada foi cobrado.'
  return 'Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow.'
}

export function transitionNotice(
  action: AdminAction,
  before: OrderStatus,
  after: OrderStatus,
): string {
  const target = TARGETS[action]
  if (after === target.status) return `Este pedido já tinha sido ${target.done}.`
  const current = orderStatusView(after).label.toLowerCase()
  if (after === before) return `A ação não chegou. O pedido continua ${current}. Tente de novo.`
  return `O pedido mudou enquanto você agia. Agora está ${current}.`
}
