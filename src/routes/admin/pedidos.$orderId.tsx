import { createFileRoute } from '@tanstack/react-router'
import { NotFound } from '@/app/NotFound'
import { RouteError } from '@/app/RouteError'
import { AdminOrderPage } from '@/features/admin-orders'
import { orderQuery } from '@/features/orders'
import { toApiFailure } from '@/shared/api/failure'

export const Route = createFileRoute('/admin/pedidos/$orderId')({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(orderQuery(params.orderId))
      return { missing: false }
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && (failure.status === 404 || failure.status === 400)) {
        return { missing: true }
      }
      throw error
    }
  },
  errorComponent: () => (
    <RouteError title="Não deu para carregar o pedido" text="O serviço de pedidos não respondeu." />
  ),
  component: AdminOrderRoute,
})

function AdminOrderRoute() {
  const { orderId } = Route.useParams()
  const { missing } = Route.useLoaderData()
  if (missing) return <NotFound />
  return <AdminOrderPage orderId={orderId} />
}
