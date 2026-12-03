import { createFileRoute, Link } from '@tanstack/react-router'
import { buttonVariants } from '@/shared/ui/Button'

export const Route = createFileRoute('/(loja)/sem-acesso')({
  component: NoAccess,
})

function NoAccess() {
  return (
    <section className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
      <h1 className="text-lg font-semibold">Esta área é só para administradores</h1>
      <p className="text-muted">
        Você entrou com uma conta de cliente. O backoffice só abre para contas de administrador.
      </p>
      <Link to="/" className={buttonVariants({ variant: 'primary' })}>
        Voltar à loja
      </Link>
    </section>
  )
}
