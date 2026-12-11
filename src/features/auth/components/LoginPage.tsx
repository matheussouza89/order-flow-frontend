import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toApiFailure } from '@/shared/api/failure'
import { Button } from '@/shared/ui/Button'
import { controlClass, Field } from '@/shared/ui/Field'
import { Note } from '@/shared/ui/Note'
import { login } from '../api'
import { homeFor } from '../guards'
import { loginSchema, type AuthSearch, type LoginValues } from '../schemas'
import { getSession, signIn } from '../session'
import { AuthCard } from './AuthCard'

const NOTICES: Record<NonNullable<AuthSearch['motivo']>, string> = {
  carrinho: 'Entre para adicionar o produto ao carrinho. Ele entra assim que você entrar.',
  sessao: 'Sua sessão terminou. Entre de novo para continuar de onde parou.',
  admin: 'Entre com uma conta de administrador para abrir o backoffice.',
}

export const UNAVAILABLE_TEXT = 'O serviço de contas não respondeu. Tente de novo em instantes.'

export function LoginPage({ search }: { search: AuthSearch }) {
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function submit(values: LoginValues) {
    setFailure(null)
    try {
      signIn(await login(values))
      const session = getSession()
      if (session) await navigate({ href: homeFor(session, search.volta) })
    } catch (error) {
      const result = toApiFailure(error)
      setFailure(
        result.kind === 'http' && result.status === 401
          ? 'E-mail ou senha não conferem.'
          : UNAVAILABLE_TEXT,
      )
    }
  }

  return (
    <AuthCard title="Entrar">
      {import.meta.env.VITE_MOCKS === 'true' && (
        <Note tone="info">
          Demonstração com dados de exemplo, que voltam ao início quando a página recarrega. Para a
          loja, entre com qualquer e-mail; para o backoffice, com admin@exemplo.com. A senha pode
          ser qualquer uma.
        </Note>
      )}
      {search.motivo && <Note tone="info">{NOTICES[search.motivo]}</Note>}
      {failure && <Note tone="danger">{failure}</Note>}
      <form noValidate onSubmit={form.handleSubmit(submit)} className="grid gap-4">
        <Field label="E-mail" error={form.formState.errors.email?.message}>
          <input
            className={controlClass}
            type="email"
            autoComplete="email"
            {...form.register('email')}
          />
        </Field>
        <Field label="Senha" error={form.formState.errors.password?.message}>
          <input
            className={controlClass}
            type="password"
            autoComplete="current-password"
            {...form.register('password')}
          />
        </Field>
        <Button type="submit" variant="primary" block pending={form.formState.isSubmitting}>
          Entrar
        </Button>
      </form>
      <p className="flex justify-center gap-1.5 text-[15px] text-muted">
        Ainda não tem conta?
        <Link
          to="/criar-conta"
          search={search}
          className="text-accent underline underline-offset-3"
        >
          Criar conta
        </Link>
      </p>
    </AuthCard>
  )
}
