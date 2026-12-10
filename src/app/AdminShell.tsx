import * as Dialog from '@radix-ui/react-dialog'
import { Link, Outlet } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { ConnectionBanner } from './ConnectionBanner'
import { SkipLink } from './SkipLink'
import { barButtonClass, ThemeButton, ThemeChoice } from './ThemeControls'
import { useSignOut } from './useSignOut'

const sideLinkClass =
  'flex h-10 items-center rounded-control px-2 text-[15px] font-medium text-bar-muted transition-colors hover:bg-bar-active hover:text-bar-ink aria-[current=page]:bg-bar-active aria-[current=page]:text-bar-ink aria-[current=page]:shadow-[inset_2px_0_0_var(--ring-dark)]'

const menuLinkClass =
  'flex h-12 w-full items-center px-4 text-left text-base font-medium aria-[current=page]:bg-accent-soft aria-[current=page]:shadow-[inset_3px_0_0_var(--accent)]'

function AreaLinks({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  return (
    <>
      <Link
        to="/admin"
        activeOptions={{ exact: true, includeSearch: false }}
        className={className}
        onClick={onNavigate}
      >
        Pedidos
      </Link>
      <Link to="/admin/produtos" className={className} onClick={onNavigate}>
        Produtos
      </Link>
      <Link to="/admin/vendas" className={className} onClick={onNavigate}>
        Vendas
      </Link>
      <Link to="/admin/notificacoes" className={className} onClick={onNavigate}>
        Notificações
      </Link>
    </>
  )
}

function Brand({ className }: { className: string }) {
  return (
    <div className={className}>
      <span className="font-cond text-xl font-bold text-bar-ink">OrderFlow</span>
      <span className="text-[13px] text-bar-muted">Backoffice</span>
    </div>
  )
}

function SideBar() {
  const leave = useSignOut()
  return (
    <header className="on-bar sticky top-0 flex h-dvh flex-col gap-6 bg-bar px-3 py-4 text-bar-ink">
      <Brand className="grid px-2" />
      <nav aria-label="Backoffice" className="grid gap-1">
        <AreaLinks className={sideLinkClass} />
      </nav>
      <div className="mt-auto grid gap-1">
        <Link to="/" className={sideLinkClass}>
          Ver loja
        </Link>
        <div className="flex items-center justify-between">
          <button type="button" className={barButtonClass} onClick={() => void leave()}>
            Sair
          </button>
          <ThemeButton />
        </div>
      </div>
    </header>
  )
}

function TopMenu() {
  const [open, setOpen] = useState(false)
  const leave = useSignOut()
  const close = () => setOpen(false)
  return (
    <header className="on-bar sticky top-0 z-30 flex h-14 items-center gap-1 bg-bar pr-2 pl-4 text-bar-ink">
      <Brand className="mr-auto flex items-baseline gap-2" />
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button type="button" className={barButtonClass}>
            {open ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
            Menu
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 top-14 z-40 bg-overlay" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 top-14 z-50 border-b border-line bg-raised pt-2 pb-4 text-ink shadow-float"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <nav aria-label="Backoffice" className="grid">
              <AreaLinks className={menuLinkClass} onNavigate={close} />
            </nav>
            <div className="mx-4 my-2 border-t border-line-soft" />
            <Link to="/" className={menuLinkClass} onClick={close}>
              Ver loja
            </Link>
            <div className="mx-4 my-2 border-t border-line-soft" />
            <ThemeChoice />
            <div className="mx-4 my-2 border-t border-line-soft" />
            <button
              type="button"
              className={menuLinkClass}
              onClick={() => {
                close()
                void leave()
              }}
            >
              Sair
            </button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  )
}

export function AdminShell() {
  const desktop = useMediaQuery(DESKTOP_QUERY)
  return (
    <div className={desktop ? 'grid min-h-dvh grid-cols-[208px_1fr]' : 'flex min-h-dvh flex-col'}>
      <SkipLink />
      {desktop ? <SideBar /> : <TopMenu />}
      <div className="flex min-w-0 flex-1 flex-col">
        <ConnectionBanner />
        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
