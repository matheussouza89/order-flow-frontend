import { createFileRoute, redirect } from '@tanstack/react-router'
import { authSearchSchema, getSession, homeFor, LoginPage } from '@/features/auth'

export const Route = createFileRoute('/(loja)/entrar')({
  validateSearch: authSearchSchema,
  beforeLoad: ({ search }) => {
    const session = getSession()
    if (session) throw redirect({ href: homeFor(session, search.volta) })
  },
  component: LoginRoute,
})

function LoginRoute() {
  return <LoginPage search={Route.useSearch()} />
}
