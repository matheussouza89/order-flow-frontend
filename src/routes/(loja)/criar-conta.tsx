import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/(loja)/criar-conta')({
  component: () => <PageHeader title="Criar conta" />,
})
