import { createFileRoute } from '@tanstack/react-router'
import { requireCustomer } from '@/features/auth'
import { CartPage } from '@/features/cart'

export const Route = createFileRoute('/(loja)/carrinho')({
  beforeLoad: ({ location }) => requireCustomer(location.href),
  component: CartPage,
})
