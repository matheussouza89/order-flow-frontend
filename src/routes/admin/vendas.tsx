import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/admin/vendas')({
  component: () => <PageHeader title="Vendas" />,
})
