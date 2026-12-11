import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { NotificationsPage } from '@/features/notifications'
import { notificationsSearchSchema } from '@/features/notifications/search'

export const Route = createFileRoute('/admin/notificacoes')({
  validateSearch: notificationsSearchSchema,
  search: { middlewares: [stripSearchParams({ estado: 'falhou', page: 1 })] },
  component: NotificationsRoute,
})

function NotificationsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <NotificationsPage
      search={search}
      onSearchChange={(next, options) => void navigate({ search: next, replace: options?.replace })}
    />
  )
}
