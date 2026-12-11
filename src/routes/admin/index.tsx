import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { AdminOrdersPage } from '@/features/admin-orders'
import { adminOrdersSearchSchema } from '@/features/admin-orders/search'

export const Route = createFileRoute('/admin/')({
  validateSearch: adminOrdersSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1, ordem: 'recentes' })] },
  component: AdminOrdersRoute,
})

function AdminOrdersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AdminOrdersPage
      search={search}
      onSearchChange={(next, options) => void navigate({ search: next, replace: options?.replace })}
    />
  )
}
