import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/features/auth'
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

export function useAddToCart() {
  return useCartMutation((item: { productId: string; quantity: number }) =>
    addCartItem(item.productId, item.quantity),
  )
}

export function useSetQuantity() {
  return useCartMutation((item: { productId: string; quantity: number }) =>
    setCartItemQuantity(item.productId, item.quantity),
  )
}

export function useRemoveItem() {
  return useCartMutation((productId: string) => removeCartItem(productId))
}
