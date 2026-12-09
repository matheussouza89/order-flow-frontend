import { createFileRoute } from '@tanstack/react-router'
import { SalesPage, salesSearchSchema } from '@/features/sales'

export const Route = createFileRoute('/admin/vendas')({
  validateSearch: salesSearchSchema,
  component: SalesRoute,
})

function SalesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <SalesPage search={search} onSearchChange={(next) => void navigate({ search: next })} />
}
