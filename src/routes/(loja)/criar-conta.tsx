import { createFileRoute, redirect } from '@tanstack/react-router'
import { authSearchSchema, getSession, homeFor, RegisterPage } from '@/features/auth'

export const Route = createFileRoute('/(loja)/criar-conta')({
  validateSearch: authSearchSchema,
  beforeLoad: ({ search }) => {
    const session = getSession()
    if (session) throw redirect({ href: homeFor(session, search.volta) })
  },
  component: RegisterRoute,
})

function RegisterRoute() {
  return <RegisterPage search={Route.useSearch()} />
}
