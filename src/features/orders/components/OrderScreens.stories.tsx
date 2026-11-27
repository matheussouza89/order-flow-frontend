import type { Meta, StoryObj } from '@storybook/react-vite'
import { products } from '@/mocks/data/products'
import { createOrder, resetDb } from '@/mocks/db'
import type { OrderResponse } from '@/shared/api/types'
import { OrdersListPage } from './OrdersListPage'
import { ReviewView } from './ReviewView'

const meta = {
  title: 'Telas/Pedidos',
  parameters: { app: true },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function reviewOrder(): OrderResponse {
  resetDb()
  return createOrder([
    { productId: products[2]!.id, quantity: 1, unitPrice: 1599 },
    { productId: products[4]!.id, quantity: 2 },
  ])
}

export const Revisao: Story = {
  render: () => <ReviewView order={reviewOrder()} onNotice={() => undefined} />,
}

export const RevisaoComPrecoAlterado: Story = {
  render: () => {
    const order = reviewOrder()
    localStorage.setItem(
      `orderflow.price-snapshot.${order.id}`,
      JSON.stringify({
        savedAt: Date.now(),
        total: 1828.8,
        prices: { [products[2]!.id]: 1649, [products[4]!.id]: 89.9 },
      }),
    )
    return <ReviewView order={order} onNotice={() => undefined} />
  },
}

export const MeusPedidosVazio: Story = {
  render: () => {
    resetDb()
    return <OrdersListPage page={1} onPageChange={() => undefined} />
  },
}

export const MeusPedidos: Story = {
  render: () => {
    resetDb()
    createOrder([{ productId: products[0]!.id, quantity: 1 }], 'DELIVERED', '2026-10-16T12:30:00Z')
    createOrder([{ productId: products[3]!.id, quantity: 1 }], 'SHIPPED', '2026-11-02T12:50:00Z')
    createOrder(
      [
        { productId: products[1]!.id, quantity: 1 },
        { productId: products[0]!.id, quantity: 1 },
      ],
      'CONFIRMED',
      '2026-11-18T17:32:00Z',
    )
    return <OrdersListPage page={1} onPageChange={() => undefined} />
  },
}
