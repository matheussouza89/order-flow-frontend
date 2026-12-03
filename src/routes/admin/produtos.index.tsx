import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/admin/produtos/')({
  component: () => <PageHeader title="Produtos" />,
})
