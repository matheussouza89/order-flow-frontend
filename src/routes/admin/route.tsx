import { createFileRoute } from '@tanstack/react-router'
import { AdminShell } from '@/app/AdminShell'
import { requireAdmin } from '@/features/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ location }) => requireAdmin(location.href),
  component: AdminShell,
})
