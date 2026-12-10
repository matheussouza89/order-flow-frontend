import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { NotificationsPage, notificationsSearchSchema } from '@/features/notifications'

export const Route = createFileRoute('/admin/notificacoes')({
  validateSearch: notificationsSearchSchema,
  search: { middlewares: [stripSearchParams({ estado: 'falhou', page: 1 })] },
  component: NotificationsRoute,
})

function NotificationsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <NotificationsPage search={search} onSearchChange={(next) => void navigate({ search: next })} />
  )
}
