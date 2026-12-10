import { createFileRoute } from '@tanstack/react-router'
import { SalesPage } from '@/features/sales'
import { salesSearchSchema } from '@/features/sales/search'

export const Route = createFileRoute('/admin/vendas')({
  validateSearch: salesSearchSchema,
  component: SalesRoute,
})

function SalesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return <SalesPage search={search} onSearchChange={(next) => void navigate({ search: next })} />
}
