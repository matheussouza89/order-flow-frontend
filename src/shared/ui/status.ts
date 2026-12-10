import type { NotificationState, OrderStatus, PaymentStatus } from '@/shared/api/types'

export type StatusColor =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'processing'
  | 'approved'
  | 'declined'
  | 'failed'

export type StatusView = { label: string; color: StatusColor; hollow: boolean }

const ORDER: Record<OrderStatus, StatusView> = {
  PENDING: { label: 'Pendente', color: 'pending', hollow: true },
  CONFIRMED: { label: 'Confirmado', color: 'confirmed', hollow: false },
  SHIPPED: { label: 'Enviado', color: 'shipped', hollow: false },
  DELIVERED: { label: 'Entregue', color: 'delivered', hollow: false },
  CANCELLED: { label: 'Cancelado', color: 'cancelled', hollow: false },
}

const PAYMENT: Record<PaymentStatus, StatusView> = {
  PENDING: { label: 'Processando', color: 'processing', hollow: true },
  APPROVED: { label: 'Aprovado', color: 'approved', hollow: false },
  DECLINED: { label: 'Recusado', color: 'declined', hollow: false },
  FAILED: { label: 'Falhou', color: 'failed', hollow: false },
}

const NOTIFICATION: Record<NotificationState, StatusView> = {
  PENDING: { label: 'Na fila', color: 'pending', hollow: true },
  SENT: { label: 'Enviada', color: 'approved', hollow: false },
  FAILED: { label: 'Falhou', color: 'failed', hollow: false },
  NO_RECIPIENT: { label: 'Sem destinatário', color: 'processing', hollow: false },
  SUPERSEDED: { label: 'Substituída', color: 'cancelled', hollow: false },
}

export function notificationStatusView(state: NotificationState): StatusView {
  return NOTIFICATION[state]
}

export function orderStatusView(status: OrderStatus): StatusView {
  return ORDER[status]
}

export function paymentStatusView(status: PaymentStatus): StatusView {
  return PAYMENT[status]
}
