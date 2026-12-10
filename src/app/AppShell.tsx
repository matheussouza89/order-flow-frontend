import { Outlet, useRouterState } from '@tanstack/react-router'
import { ResumeAddIntent } from '@/features/cart'
import { Toaster } from '@/shared/ui/Toaster'
import { ConnectionBanner } from './ConnectionBanner'
import { SessionEndedRedirect } from './SessionEndedRedirect'
import { SkipLink } from './SkipLink'
import { TopBar } from './TopBar'
import { UserScopedCacheReset } from './UserScopedCacheReset'

function isAdminArea(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

function StoreFrame() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <TopBar />
      <ConnectionBanner />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <ResumeAddIntent />
    </div>
  )
}

export function AppShell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return (
    <>
      {isAdminArea(pathname) ? <Outlet /> : <StoreFrame />}
      <Toaster />
      <SessionEndedRedirect />
      <UserScopedCacheReset />
    </>
  )
}
