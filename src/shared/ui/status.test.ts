import { describe, expect, it } from 'vitest'
import { orderStatusView, paymentStatusView } from './status'

describe('orderStatusView', () => {
  it.each([
    ['PENDING', 'Pendente', 'pending', true],
    ['CONFIRMED', 'Confirmado', 'confirmed', false],
    ['SHIPPED', 'Enviado', 'shipped', false],
    ['DELIVERED', 'Entregue', 'delivered', false],
    ['CANCELLED', 'Cancelado', 'cancelled', false],
  ] as const)('%s → %s', (status, label, color, hollow) => {
    expect(orderStatusView(status)).toEqual({ label, color, hollow })
  })
})

describe('paymentStatusView', () => {
  it.each([
    ['PENDING', 'Processando', 'processing', true],
    ['APPROVED', 'Aprovado', 'approved', false],
    ['DECLINED', 'Recusado', 'declined', false],
    ['FAILED', 'Falhou', 'failed', false],
  ] as const)('%s → %s', (status, label, color, hollow) => {
    expect(paymentStatusView(status)).toEqual({ label, color, hollow })
  })
})
