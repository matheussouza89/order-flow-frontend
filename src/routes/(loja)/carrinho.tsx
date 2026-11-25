import { createFileRoute } from '@tanstack/react-router'
import { requireCustomer } from '@/features/auth'
import { CartPage } from '@/features/cart'
import { Button } from '@/shared/ui/Button'

export const Route = createFileRoute('/(loja)/carrinho')({
  beforeLoad: ({ location }) => requireCustomer(location.href),
  component: CartRoute,
})

function CartRoute() {
  return (
    <CartPage
      finalizeButton={
        <Button variant="primary" block>
          Finalizar compra
        </Button>
      }
    />
  )
}
