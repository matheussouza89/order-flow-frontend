import { queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import { toApiFailure } from '@/shared/api/failure'
import type { CartItemResponse, CartResponse, OrderResponse } from '@/shared/api/types'

export type Cart = { items: CartItemResponse[]; total: number }

const EMPTY_CART: Cart = { items: [], total: 0 }
const NO_RETRY = { noRetryAfterRefresh: true }

function toCart(response: CartResponse): Cart {
  const items = [...response.items].sort((a, b) =>
    a.productName.localeCompare(b.productName, 'pt-BR'),
  )
  return { items, total: response.total }
}

export async function fetchCart(): Promise<Cart> {
  try {
    const { data } = await api.get<CartResponse>('/cart')
    return toCart(data)
  } catch (error) {
    const failure = toApiFailure(error)
    if (failure.kind === 'http' && failure.status === 404) return EMPTY_CART
    throw error
  }
}

export async function addCartItem(productId: string, quantity: number): Promise<Cart> {
  const { data } = await api.post<CartResponse>('/cart/items', { productId, quantity }, NO_RETRY)
  return toCart(data)
}

export async function setCartItemQuantity(productId: string, quantity: number): Promise<Cart> {
  const { data } = await api.put<CartResponse>(`/cart/items/${productId}`, { quantity }, NO_RETRY)
  return toCart(data)
}

export async function removeCartItem(productId: string): Promise<Cart> {
  const { data } = await api.delete<CartResponse>(`/cart/items/${productId}`, NO_RETRY)
  return toCart(data)
}

export async function checkoutCart(): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>('/cart/checkout')
  return data
}

export const CART_KEY = ['cart'] as const

export const cartQuery = queryOptions({ queryKey: CART_KEY, queryFn: fetchCart })
