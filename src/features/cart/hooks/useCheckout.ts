import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { findRecentPendingOrder, savePriceSnapshot } from '@/features/orders'
import { toApiFailure, type ApiFailure } from '@/shared/api/failure'
import { extractUuids } from '@/shared/lib/ids'
import { CART_KEY, checkoutCart, fetchCart, removeCartItem, type Cart } from '../api'
import {
  getCheckoutState,
  isLocked,
  resetCheckoutState,
  setCheckoutState,
  useCheckoutState,
} from '../checkoutState'

export type { CheckoutStatus } from '../checkoutState'

const EMPTY_CART: Cart = { items: [], total: 0 }
const ORDER_NOT_FOUND =
  'O carrinho já não existe, e não encontramos um pedido novo. Confira em Meus pedidos.'

let sending = false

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

function isMissingCart(failure: ApiFailure): boolean {
  return failure.kind === 'http' && failure.status === 404
}

export function useCheckout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const state = useCheckoutState()

  async function openOrder(orderId: string, cart: Cart | undefined) {
    if (cart) savePriceSnapshot(orderId, cart)
    queryClient.setQueryData(CART_KEY, EMPTY_CART)
    resetCheckoutState()
    void navigate({ to: '/pedidos/$orderId', params: { orderId } })
  }

  async function resolveUncertain(since: number, cart: Cart | undefined) {
    setCheckoutState({ status: 'uncertain' })
    const current = await fetchCart().catch(() => null)
    if (!current) return
    queryClient.setQueryData(CART_KEY, current)
    if (current.items.length > 0) return
    const order = await findRecentPendingOrder(since).catch(() => null)
    if (order) await openOrder(order.id, cart)
    else setCheckoutState({ status: 'failed', failure: ORDER_NOT_FOUND, episodeStartedAt: null })
  }

  async function removePhantoms(message: string) {
    const ids = parsePhantomIds(message)
    for (const id of ids) await removeCartItem(id).catch(() => undefined)
    setCheckoutState({ status: 'phantoms-removed', removedCount: ids.length })
    void queryClient.invalidateQueries({ queryKey: CART_KEY })
  }

  async function finalize() {
    if (sending) return
    sending = true
    const before = getCheckoutState()
    const retryingUncertain = before.status === 'uncertain'
    const since =
      retryingUncertain && before.episodeStartedAt ? before.episodeStartedAt : Date.now()
    const cart = queryClient.getQueryData<Cart>(CART_KEY)
    setCheckoutState({ status: 'sending', failure: null, episodeStartedAt: since })
    try {
      const order = await checkoutCart()
      await openOrder(order.id, cart)
    } catch (error) {
      const result = toApiFailure(error)
      if (result.kind === 'http' && result.status === 409) await removePhantoms(result.message)
      else if (isCheckoutUncertain(result) || (retryingUncertain && isMissingCart(result))) {
        await resolveUncertain(since, cart)
      } else {
        setCheckoutState({ status: 'failed', failure: failureText(result), episodeStartedAt: null })
      }
    } finally {
      sending = false
    }
  }

  return {
    finalize: () => void finalize(),
    status: state.status,
    removedCount: state.removedCount,
    failure: state.failure,
    locked: isLocked(state),
  }
}
