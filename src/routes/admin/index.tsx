import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/admin/')({
  component: AdminOrdersRoute,
})

function AdminOrdersRoute() {
  return <PageHeader title="Pedidos" subtitle="De todos os clientes" />
}
