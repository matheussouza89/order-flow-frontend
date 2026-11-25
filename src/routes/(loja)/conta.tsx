import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/(loja)/conta')({
  component: () => <PageHeader title="Conta" />,
})
