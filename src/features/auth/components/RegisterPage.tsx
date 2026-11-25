import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toApiFailure, type ApiFailure } from '@/shared/api/failure'
import { Button } from '@/shared/ui/Button'
import { controlClass, Field } from '@/shared/ui/Field'
import { Note } from '@/shared/ui/Note'
import { login, register } from '../api'
import { homeFor } from '../guards'
import {
  registerSchema,
  translateFieldError,
  type AuthSearch,
  type RegisterValues,
} from '../schemas'
import { getSession, signIn } from '../session'
import { AuthCard } from './AuthCard'
import { UNAVAILABLE_TEXT } from './LoginPage'

const GENERIC_TEXT = 'Não deu para criar a conta. Confira os dados e tente de novo.'
const FIELDS = ['name', 'email', 'password'] as const

function fieldError(failure: ApiFailure) {
  if (failure.kind !== 'http' || failure.status !== 400) return null
  for (const field of FIELDS) {
    const message = failure.errors[field]
    const text = message ? translateFieldError(message) : undefined
    if (text) return { field, text }
  }
  return null
}

export function RegisterPage({ search }: { search: AuthSearch }) {
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })
  const { errors } = form.formState

  async function submit(values: RegisterValues) {
    setFailure(null)
    try {
      await register(values)
    } catch (error) {
      const result = toApiFailure(error)
      const onField = fieldError(result)
      if (result.kind === 'http' && result.status === 409) {
        form.setError('email', { message: 'Este e-mail já tem conta. Entre ou use outro e-mail.' })
      } else if (onField) {
        form.setError(onField.field, { message: onField.text })
      } else {
        setFailure(result.kind === 'http' && result.status < 500 ? GENERIC_TEXT : UNAVAILABLE_TEXT)
      }
      return
    }
    try {
      signIn(await login({ email: values.email, password: values.password }))
      const session = getSession()
      if (session) await navigate({ href: homeFor(session, search.volta) })
    } catch {
      await navigate({ to: '/entrar', search })
    }
  }

  return (
    <AuthCard title="Criar conta">
      {search.motivo === 'carrinho' && (
        <Note tone="info">
          Crie a conta para adicionar o produto ao carrinho. Ele entra assim que a conta estiver
          pronta.
        </Note>
      )}
      {failure && <Note tone="danger">{failure}</Note>}
      <form noValidate onSubmit={form.handleSubmit(submit)} className="grid gap-4">
        <Field label="Nome" error={errors.name?.message}>
          <input className={controlClass} autoComplete="name" {...form.register('name')} />
        </Field>
        <Field label="E-mail" error={errors.email?.message}>
          <input
            className={controlClass}
            type="email"
            autoComplete="email"
            {...form.register('email')}
          />
        </Field>
        <Field label="Senha" hint="Mínimo de 8 caracteres." error={errors.password?.message}>
          <input
            className={controlClass}
            type="password"
            autoComplete="new-password"
            {...form.register('password')}
          />
        </Field>
        <Button type="submit" variant="primary" block pending={form.formState.isSubmitting}>
          Criar conta
        </Button>
      </form>
      <p className="flex justify-center gap-1.5 text-[15px] text-muted">
        Já tem conta?
        <Link to="/entrar" search={search} className="text-accent underline underline-offset-3">
          Entrar
        </Link>
      </p>
    </AuthCard>
  )
}
