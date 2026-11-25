import { describe, expect, it, vi } from 'vitest'
import type { OrderResponse } from '@/shared/api/types'
import { comparePrices, readPriceSnapshot, savePriceSnapshot } from './priceSnapshot'

const order: OrderResponse = {
  id: 'o-1',
  status: 'PENDING',
  total: 1778.8,
  createdAt: '2026-11-20T13:14:00Z',
  updatedAt: '2026-11-20T13:14:00Z',
  items: [
    {
      id: 'i-1',
      productId: 'm',
      productName: 'Monitor 27" 165 Hz',
      unitPrice: 1599,
      quantity: 1,
      subtotal: 1599,
    },
    {
      id: 'i-2',
      productId: 'p',
      productName: 'Mousepad estendido',
      unitPrice: 89.9,
      quantity: 2,
      subtotal: 179.8,
    },
  ],
}

const cart = (monitor: number, total: number) => ({
  items: [
    { productId: 'm', price: monitor },
    { productId: 'p', price: 89.9 },
  ],
  total,
})

describe('cópia de preços', () => {
  it('guarda e lê pela chave do pedido', () => {
    savePriceSnapshot('o-1', cart(1649, 1828.8))
    expect(localStorage.getItem('orderflow.price-snapshot.o-1')).not.toBeNull()
    expect(readPriceSnapshot('o-1')).toMatchObject({ total: 1828.8, prices: { m: 1649, p: 89.9 } })
  })

  it('apaga e ignora cópia com mais de 7 dias', () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(0)
    savePriceSnapshot('o-1', cart(1649, 1828.8))
    now.mockReturnValue(7 * 24 * 3600 * 1000 + 1)
    expect(readPriceSnapshot('o-1')).toBeNull()
    expect(localStorage.getItem('orderflow.price-snapshot.o-1')).toBeNull()
  })
})

describe('comparePrices', () => {
  it('não acusa mudança quando os preços batem', () => {
    savePriceSnapshot('o-1', cart(1599, 1778.8))
    expect(comparePrices(order, readPriceSnapshot('o-1')!)).toBeNull()
  })

  it('lista o item que mudou e os dois totais', () => {
    savePriceSnapshot('o-1', cart(1649, 1828.8))
    expect(comparePrices(order, readPriceSnapshot('o-1')!)).toEqual({
      items: [{ productId: 'm', productName: 'Monitor 27" 165 Hz', before: 1649, after: 1599 }],
      totalBefore: 1828.8,
      totalAfter: 1778.8,
    })
  })

  it('compara em centavos', () => {
    const tiny: OrderResponse = {
      ...order,
      total: 0.3,
      items: [
        { id: 'i', productId: 'x', productName: 'X', unitPrice: 0.3, quantity: 1, subtotal: 0.3 },
      ],
    }
    savePriceSnapshot('o-1', { items: [{ productId: 'x', price: 0.1 + 0.2 }], total: 0.1 + 0.2 })
    expect(comparePrices(tiny, readPriceSnapshot('o-1')!)).toBeNull()
  })
})
