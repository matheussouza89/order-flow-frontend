import type { CartItemResponse } from '@/shared/api/types'
import { products } from './data/products'

type CartLine = { productId: string; quantity: number }

export const db = {
  cart: [] as CartLine[],
}

export function resetDb() {
  db.cart = []
}

export function cartResponse() {
  const items: CartItemResponse[] = db.cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    if (!product) return []
    return [
      {
        productId: product.id,
        productName: product.name,
        quantity: line.quantity,
        price: product.price,
        totalPrice: Math.round(product.price * line.quantity * 100) / 100,
      },
    ]
  })
  const total = Math.round(items.reduce((sum, item) => sum + item.totalPrice, 0) * 100) / 100
  return { id: 'cliente-1', items, total }
}
