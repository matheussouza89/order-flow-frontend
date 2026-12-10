import * as Dialog from '@radix-ui/react-dialog'
import { Link } from '@tanstack/react-router'
import { Menu, ShoppingCart, X } from 'lucide-react'
import { useState } from 'react'
import { useSession, type Session } from '@/features/auth'
import { useCartCount } from '@/features/cart'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { barButtonClass, ThemeButton, ThemeChoice } from './ThemeControls'
import { useSignOut } from './useSignOut'

const barLinkClass =
  'inline-flex h-full items-center px-2 text-[15px] font-medium whitespace-nowrap text-bar-muted hover:text-bar-ink aria-[current=page]:text-bar-ink aria-[current=page]:shadow-[inset_0_-2px_0_var(--ring-dark)]'

const menuLinkClass =
  'flex h-12 w-full items-center px-4 text-left text-base font-medium aria-[current=page]:bg-accent-soft aria-[current=page]:shadow-[inset_3px_0_0_var(--accent)]'

function isCustomer(session: Session | null): boolean {
  return session?.role === 'USER'
}

function cartLabel(count: number): string {
  return count === 1 ? 'Carrinho, 1 item' : `Carrinho, ${count} itens`
}

function CartLink({ className, compact }: { className: string; compact: boolean }) {
  const count = useCartCount()
  return (
    <Link to="/carrinho" aria-label={cartLabel(count)} className={className}>
      <ShoppingCart aria-hidden="true" className="size-5" />
      <span className="num">{compact ? count : `Carrinho (${count})`}</span>
    </Link>
  )
}

function isAdmin(session: Session | null): boolean {
  return session?.role === 'ADMIN'
}

function DesktopNav({ session }: { session: Session | null }) {
  const leave = useSignOut()
  return (
    <>
      <nav aria-label="Loja" className="flex h-full items-stretch gap-2">
        <Link to="/" activeOptions={{ exact: true }} className={barLinkClass}>
          Catálogo
        </Link>
        {isCustomer(session) && (
          <>
            <Link to="/pedidos" className={barLinkClass}>
              Pedidos
            </Link>
            <Link to="/conta" className={barLinkClass}>
              Conta
            </Link>
            <CartLink className={`${barLinkClass} gap-1.5`} compact={false} />
          </>
        )}
        {isAdmin(session) && (
          <Link to="/admin" className={barLinkClass}>
            Backoffice
          </Link>
        )}
        {!session && (
          <Link to="/entrar" className={barLinkClass}>
            Entrar
          </Link>
        )}
      </nav>
      {session && (
        <button type="button" className={barButtonClass} onClick={() => void leave()}>
          Sair
        </button>
      )}
      <ThemeButton />
    </>
  )
}

function MobileMenu({ session }: { session: Session | null }) {
  const [open, setOpen] = useState(false)
  const leave = useSignOut()
  const close = () => setOpen(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {isCustomer(session) && <CartLink className={barButtonClass} compact />}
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
          <nav aria-label="Loja" className="grid">
            <Link to="/" activeOptions={{ exact: true }} className={menuLinkClass} onClick={close}>
              Catálogo
            </Link>
            {isCustomer(session) && (
              <>
                <Link to="/pedidos" className={menuLinkClass} onClick={close}>
                  Meus pedidos
                </Link>
                <Link to="/conta" className={menuLinkClass} onClick={close}>
                  Conta
                </Link>
              </>
            )}
            {isAdmin(session) && (
              <Link to="/admin" className={menuLinkClass} onClick={close}>
                Backoffice
              </Link>
            )}
            {!session && (
              <Link to="/entrar" className={menuLinkClass} onClick={close}>
                Entrar
              </Link>
            )}
          </nav>
          <div className="mx-4 my-2 border-t border-line-soft" />
          <ThemeChoice />
          {session && (
            <>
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
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function TopBar() {
  const session = useSession()
  const mobile = useMediaQuery(MOBILE_QUERY)
  return (
    <header className="on-bar sticky top-0 z-30 flex h-14 items-center gap-1 bg-bar pr-2 pl-4 text-bar-ink">
      <Link to="/" className="mr-auto font-cond text-xl font-bold">
        OrderFlow
      </Link>
      {mobile ? <MobileMenu session={session} /> : <DesktopNav session={session} />}
    </header>
  )
}
