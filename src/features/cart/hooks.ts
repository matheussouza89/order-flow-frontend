import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/features/auth'
import { isTransient, toApiFailure, type ApiFailure } from '@/shared/api/failure'
import {
  addCartItem,
  CART_KEY,
  cartQuery,
  removeCartItem,
  setCartItemQuantity,
  type Cart,
} from './api'

export function useCart() {
  const session = useSession()
  return useQuery({ ...cartQuery, enabled: session?.role === 'USER' })
}

export function useCartCount(): number {
  const { data } = useCart()
  return data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0
}

function useCartMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<Cart>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (cart) => queryClient.setQueryData(CART_KEY, cart),
    onError: () => queryClient.invalidateQueries({ queryKey: CART_KEY }),
  })
}

function quantityOf(cart: Cart | undefined, productId: string): number | undefined {
  if (!cart) return undefined
  return cart.items.find((item) => item.productId === productId)?.quantity ?? 0
}

function mayHaveWritten(failure: ApiFailure): boolean {
  return isTransient(failure) || (failure.kind === 'http' && failure.status === 401)
}

export function useAddToCart() {
  const queryClient = useQueryClient()
  return useCartMutation(async (item: { productId: string; quantity: number }) => {
    const before = quantityOf(queryClient.getQueryData<Cart>(CART_KEY), item.productId)
    try {
      return await addCartItem(item.productId, item.quantity)
    } catch (error) {
      if (before === undefined || !mayHaveWritten(toApiFailure(error))) throw error
      const cart = await queryClient.fetchQuery({ ...cartQuery, staleTime: 0 }).catch(() => null)
      if (cart && (quantityOf(cart, item.productId) ?? 0) >= before + item.quantity) return cart
      throw error
    }
  })
}

export function useSetQuantity() {
  return useCartMutation((item: { productId: string; quantity: number }) =>
    setCartItemQuantity(item.productId, item.quantity),
  )
}

export function useRemoveItem() {
  return useCartMutation((productId: string) => removeCartItem(productId))
}
