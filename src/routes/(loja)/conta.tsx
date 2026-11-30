import { createFileRoute } from '@tanstack/react-router'
import { AccountPage } from '@/features/account'
import { requireCustomer } from '@/features/auth'

export const Route = createFileRoute('/(loja)/conta')({
  beforeLoad: ({ location }) => requireCustomer(location.href),
  component: AccountPage,
})
