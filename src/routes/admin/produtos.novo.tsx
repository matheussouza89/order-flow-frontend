import { createFileRoute } from '@tanstack/react-router'
import { ProductForm } from '@/features/admin-products'

export const Route = createFileRoute('/admin/produtos/novo')({
  component: ProductForm,
})
