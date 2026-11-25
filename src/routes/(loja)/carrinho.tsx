import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/shared/ui/PageHeader'

export const Route = createFileRoute('/(loja)/carrinho')({
  component: () => <PageHeader title="Carrinho" />,
})
