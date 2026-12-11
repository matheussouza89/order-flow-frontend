import { Link, useRouterState } from '@tanstack/react-router'
import { buttonVariants } from '@/shared/ui/Button'
import { isAdminArea } from './adminArea'

export function NotFound() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const admin = isAdminArea(pathname)
  return (
    <section className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
      <h1 className="text-lg font-semibold">Página não encontrada</h1>
      <p className="text-muted">
        O endereço pode estar errado, ou o que você procura não existe mais.
      </p>
      <Link to={admin ? '/admin' : '/'} className={buttonVariants({ variant: 'primary' })}>
        {admin ? 'Ir para Pedidos' : 'Ir para o catálogo'}
      </Link>
    </section>
  )
}
