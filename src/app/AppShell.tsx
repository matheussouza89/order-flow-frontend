import { Outlet } from '@tanstack/react-router'
import { ResumeAddIntent } from '@/features/cart'
import { Toaster } from '@/shared/ui/Toaster'
import { ConnectionBanner } from './ConnectionBanner'
import { SessionEndedRedirect } from './SessionEndedRedirect'
import { TopBar } from './TopBar'
import { UserScopedCacheReset } from './UserScopedCacheReset'

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-control bg-surface px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <TopBar />
      <ConnectionBanner />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <Toaster />
      <SessionEndedRedirect />
      <UserScopedCacheReset />
      <ResumeAddIntent />
    </div>
  )
}
