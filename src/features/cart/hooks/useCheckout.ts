import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { findRecentPendingOrder, savePriceSnapshot } from '@/features/orders'
import { toApiFailure, type ApiFailure } from '@/shared/api/failure'
import { extractUuids } from '@/shared/lib/ids'
import { CART_KEY, checkoutCart, fetchCart, removeCartItem, type Cart } from '../api'

export type CheckoutStatus = 'idle' | 'sending' | 'uncertain' | 'phantoms-removed' | 'failed'

const EMPTY_CART: Cart = { items: [], total: 0 }

export function parsePhantomIds(message: string): string[] {
  return extractUuids(message)
}

export function isCheckoutUncertain(failure: ApiFailure): boolean {
  if (failure.kind !== 'http') return true
  if (failure.status === 504) return true
  return failure.status === 503 && failure.message === 'Service unavailable: orders'
}

function failureText(failure: ApiFailure): string {
  if (failure.kind === 'http' && failure.status === 503) {
    return 'O catálogo não respondeu. Nada foi criado. Tente de novo.'
  }
  return 'Não deu para finalizar agora. Nada foi criado. Tente de novo.'
}

export function useCheckout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const sending = useRef(false)
  const [status, setStatus] = useState<CheckoutStatus>('idle')
  const [removedCount, setRemovedCount] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)

  async function openOrder(orderId: string, cart: Cart | undefined) {
    if (cart) savePriceSnapshot(orderId, cart)
    queryClient.setQueryData(CART_KEY, EMPTY_CART)
    setStatus('idle')
    await navigate({ to: '/pedidos/$orderId', params: { orderId } })
  }

  async function resolveUncertain(clickedAt: number, cart: Cart | undefined) {
    setStatus('uncertain')
    const current = await fetchCart().catch(() => null)
    if (!current || current.items.length > 0) return
    const order = await findRecentPendingOrder(clickedAt).catch(() => null)
    if (order) await openOrder(order.id, cart)
  }

  async function removePhantoms(message: string) {
    const ids = parsePhantomIds(message)
    for (const id of ids) await removeCartItem(id).catch(() => undefined)
    setRemovedCount(ids.length)
    setStatus('phantoms-removed')
    void queryClient.invalidateQueries({ queryKey: CART_KEY })
  }

  async function finalize() {
    if (sending.current) return
    sending.current = true
    const clickedAt = Date.now()
    const cart = queryClient.getQueryData<Cart>(CART_KEY)
    setStatus('sending')
    setFailure(null)
    try {
      const order = await checkoutCart()
      await openOrder(order.id, cart)
    } catch (error) {
      const result = toApiFailure(error)
      if (result.kind === 'http' && result.status === 409) await removePhantoms(result.message)
      else if (isCheckoutUncertain(result)) await resolveUncertain(clickedAt, cart)
      else {
        setFailure(failureText(result))
        setStatus('failed')
      }
    } finally {
      sending.current = false
    }
  }

  return {
    finalize: () => void finalize(),
    status,
    removedCount,
    failure,
    locked: status === 'uncertain' || status === 'sending',
  }
}
