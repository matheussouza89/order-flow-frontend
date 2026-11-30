import type { OrderResponse } from '@/shared/api/types'
import { toCents } from '@/shared/lib/money'
import { localStore, priceSnapshotKey } from '@/shared/lib/storage'

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export type PriceSnapshot = { savedAt: number; total: number; prices: Record<string, number> }

export type PriceChange = {
  items: { productId: string; productName: string; before: number; after: number }[]
  totalBefore: number
  totalAfter: number
}

type CartPrices = { items: { productId: string; price: number }[]; total: number }

export function savePriceSnapshot(orderId: string, cart: CartPrices): void {
  const snapshot: PriceSnapshot = {
    savedAt: Date.now(),
    total: cart.total,
    prices: Object.fromEntries(cart.items.map((item) => [item.productId, item.price])),
  }
  localStore.set(priceSnapshotKey(orderId), JSON.stringify(snapshot))
}

export function clearPriceSnapshot(orderId: string): void {
  localStore.remove(priceSnapshotKey(orderId))
}

function isSnapshot(value: unknown): value is PriceSnapshot {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<PriceSnapshot>
  return (
    typeof candidate.savedAt === 'number' &&
    typeof candidate.total === 'number' &&
    typeof candidate.prices === 'object' &&
    candidate.prices !== null
  )
}

export function readPriceSnapshot(orderId: string): PriceSnapshot | null {
  const stored = localStore.get(priceSnapshotKey(orderId))
  if (!stored) return null
  try {
    const parsed: unknown = JSON.parse(stored)
    if (!isSnapshot(parsed) || Date.now() - parsed.savedAt > MAX_AGE_MS) {
      clearPriceSnapshot(orderId)
      return null
    }
    return parsed
  } catch {
    clearPriceSnapshot(orderId)
    return null
  }
}

export function comparePrices(order: OrderResponse, snapshot: PriceSnapshot): PriceChange | null {
  const items = order.items.flatMap((item) => {
    const before = snapshot.prices[item.productId]
    if (before === undefined || toCents(before) === toCents(item.unitPrice)) return []
    return [
      {
        productId: item.productId,
        productName: item.productName,
        before,
        after: item.unitPrice,
      },
    ]
  })
  if (items.length === 0 && toCents(snapshot.total) === toCents(order.total)) return null
  return { items, totalBefore: snapshot.total, totalAfter: order.total }
}
