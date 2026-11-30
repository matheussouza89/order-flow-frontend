import { sessionStore, STORAGE_KEYS } from '@/shared/lib/storage'

export type AddIntent = { productId: string; quantity: number; productName: string }

export function rememberAddIntent(intent: AddIntent): void {
  sessionStore.set(STORAGE_KEYS.addIntent, JSON.stringify(intent))
}

export function takeAddIntent(): AddIntent | null {
  const stored = sessionStore.get(STORAGE_KEYS.addIntent)
  sessionStore.remove(STORAGE_KEYS.addIntent)
  if (!stored) return null
  try {
    const parsed = JSON.parse(stored) as Partial<AddIntent>
    if (typeof parsed.productId !== 'string' || typeof parsed.productName !== 'string') return null
    const quantity = Number(parsed.quantity)
    if (!Number.isInteger(quantity) || quantity < 1) return null
    return { productId: parsed.productId, quantity, productName: parsed.productName }
  } catch {
    return null
  }
}
