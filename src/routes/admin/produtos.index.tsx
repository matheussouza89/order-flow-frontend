import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { AdminProductsPage, adminProductsSearchSchema } from '@/features/admin-products'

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
      onPageChange={(next) => void navigate({ search: { page: next } })}
    />
  )
}
