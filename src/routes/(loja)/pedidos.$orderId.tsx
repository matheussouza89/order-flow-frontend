import { createFileRoute, notFound } from '@tanstack/react-router'
import { requireCustomer } from '@/features/auth'
import { OrderPage, orderQuery } from '@/features/orders'
import { toApiFailure } from '@/shared/api/failure'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'

export const Route = createFileRoute('/(loja)/pedidos/$orderId')({
  beforeLoad: ({ location }) => requireCustomer(location.href),
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(orderQuery(params.orderId))
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && (failure.status === 404 || failure.status === 400)) {
        throw notFound()
      }
      throw error
    }
  },
  errorComponent: ({ reset }) => (
    <ErrorBlock
      prominent
      title="Não deu para carregar o pedido"
      text="O serviço de pedidos não respondeu. Seus pedidos continuam guardados."
      onRetry={reset}
    />
  ),
  component: OrderRoute,
})

function OrderRoute() {
  const { orderId } = Route.useParams()
  return <OrderPage orderId={orderId} />
}
