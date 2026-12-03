import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/admin/notificacoes')({
  component: () => <PageHeader title="Notificações" />,
})
