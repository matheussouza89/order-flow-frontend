import { describe, expect, it } from 'vitest'
import type { OrderResponse, OrderStatus } from '@/shared/api/types'
import { cancelDescription, shipGate, transitionNotice } from './rules'

function order(status: OrderStatus): OrderResponse {
  return {
    id: '3f2a9c41-0000-4000-8000-000000000001',
    status,
    total: 100,
    items: [],
    createdAt: '2026-11-18T17:32:00Z',
    updatedAt: '2026-11-18T17:32:00Z',
  }
}

describe('shipGate', () => {
  it.each([
    ['approved', { allowed: true, reason: null }],
    ['loading', { allowed: false, reason: 'Consultando o pagamento' }],
    ['processing', { allowed: false, reason: 'Liberado quando o pagamento for aprovado' }],
    ['no-answer', { allowed: false, reason: 'Liberado quando o pagamento for aprovado' }],
    ['declined', { allowed: false, reason: 'Pagamento não aprovado' }],
    ['failed', { allowed: false, reason: 'Pagamento não aprovado' }],
    ['unavailable', { allowed: false, reason: 'Pagamento indisponível agora' }],
  ] as const)('confirmado com pagamento %s', (payment, expected) => {
    expect(shipGate(order('CONFIRMED'), payment)).toEqual(expected)
  })

  it.each(['PENDING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const)(
    'fora de confirmado (%s), não há envio',
    (status) => {
      expect(shipGate(order(status), 'approved')).toEqual({ allowed: false, reason: null })
    },
  )
})

describe('transitionNotice', () => {
  it('a ação já tinha acontecido', () => {
    expect(transitionNotice('ship', 'CONFIRMED', 'SHIPPED')).toBe(
      'Este pedido já tinha sido enviado.',
    )
    expect(transitionNotice('deliver', 'SHIPPED', 'DELIVERED')).toBe(
      'Este pedido já tinha sido entregue.',
    )
    expect(transitionNotice('cancel', 'PENDING', 'CANCELLED')).toBe(
      'Este pedido já tinha sido cancelado.',
    )
  })

  it('nada mudou', () => {
    expect(transitionNotice('ship', 'CONFIRMED', 'CONFIRMED')).toBe(
      'A ação não chegou. O pedido continua confirmado. Tente de novo.',
    )
  })

  it('o pedido mudou para outro status', () => {
    expect(transitionNotice('deliver', 'SHIPPED', 'CANCELLED')).toBe(
      'O pedido mudou enquanto você agia. Agora está cancelado.',
    )
  })
})

describe('cancelDescription', () => {
  it('pendente não foi cobrado', () => {
    expect(cancelDescription(order('PENDING'), 'no-payment')).toBe('Nada foi cobrado.')
  })

  it('confirmado com pagamento recusado não foi cobrado', () => {
    expect(cancelDescription(order('CONFIRMED'), 'declined')).toBe(
      'O pagamento foi recusado: nada foi cobrado.',
    )
  })

  it.each(['approved', 'failed', 'processing', 'unavailable'] as const)(
    'confirmado com pagamento %s avisa que o estorno é fora do OrderFlow',
    (payment) => {
      expect(cancelDescription(order('CONFIRMED'), payment)).toBe(
        'Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow.',
      )
    },
  )
})
