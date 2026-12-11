import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { AdminProductsPage } from '@/features/admin-products'
import { adminProductsSearchSchema } from '@/features/admin-products/search'

export const Route = createFileRoute('/admin/produtos/')({
  validateSearch: adminProductsSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  component: AdminProductsRoute,
})

function AdminProductsRoute() {
  const { page } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AdminProductsPage
      page={page}
      onPageChange={(next, options) =>
        void navigate({ search: { page: next }, replace: options?.replace })
      }
    />
  )
}
