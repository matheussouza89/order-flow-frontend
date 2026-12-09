import { createFileRoute } from '@tanstack/react-router'
import { AdminShell } from '@/app/AdminShell'
import { NotFound } from '@/app/NotFound'
import { requireAdmin } from '@/features/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ location }) => requireAdmin(location.href),
  component: AdminShell,
  notFoundComponent: NotFound,
})
