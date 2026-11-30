import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { z } from 'zod'
import { requireCustomer } from '@/features/auth'
import { OrdersListPage } from '@/features/orders'

const ordersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1).default(1),
})

export const Route = createFileRoute('/(loja)/pedidos/')({
  validateSearch: ordersSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  beforeLoad: ({ location }) => requireCustomer(location.href),
  component: OrdersRoute,
})

function OrdersRoute() {
  const { page } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <OrdersListPage
      page={page}
      onPageChange={(next) => void navigate({ search: { page: next } })}
    />
  )
}
