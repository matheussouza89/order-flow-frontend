import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/shared/ui/Button'

export function NotFound() {
  return (
    <section className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
      <h1 className="text-lg font-semibold">Página não encontrada</h1>
      <p className="text-muted">
        O endereço pode estar errado, ou o que você procura não existe mais.
      </p>
      <Link to="/" className={buttonVariants({ variant: 'primary' })}>
        Ir para o catálogo
      </Link>
    </section>
  )
}
