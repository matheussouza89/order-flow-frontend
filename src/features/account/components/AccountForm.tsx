import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { translateFieldError } from '@/features/auth'
import { toApiFailure } from '@/shared/api/failure'
import type { UserResponse } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { controlClass, Field } from '@/shared/ui/Field'
import { Note } from '@/shared/ui/Note'
import { showSuccess } from '@/shared/ui/Toaster'
import { userKey } from '../api'

const UNAVAILABLE_TEXT = 'O serviço de contas não respondeu. Tente de novo em instantes.'
const CONFLICT_TEXT = 'Este e-mail já tem conta. Entre ou use outro e-mail.'

type AccountFormProps = {
  userId: string
  field: 'name' | 'email' | 'password'
  label: string
  hint?: string
  type?: 'text' | 'email' | 'password'
  autoComplete: string
  initialValue: string
  schema: z.ZodType<string, string>
  submitLabel: string
  successText: string
  save: (value: string) => Promise<UserResponse>
  clearAfterSave?: boolean
}

export function AccountForm({
  userId,
  field,
  label,
  hint,
  type = 'text',
  autoComplete,
  initialValue,
  schema,
  submitLabel,
  successText,
  save,
  clearAfterSave = false,
}: AccountFormProps) {
  const queryClient = useQueryClient()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<{ value: string }>({
    resolver: zodResolver(z.object({ value: schema })),
    defaultValues: { value: initialValue },
  })

  async function submit({ value }: { value: string }) {
    setFailure(null)
    try {
      const user = await save(value)
      queryClient.setQueryData(userKey(userId), user)
      form.reset({ value: clearAfterSave ? '' : value })
      showSuccess(successText)
    } catch (error) {
      const result = toApiFailure(error)
      if (result.kind === 'http' && result.status === 409) {
        form.setError('value', { message: CONFLICT_TEXT })
        return
      }
      const serverText = result.kind === 'http' ? result.errors[field] : undefined
      const translated = serverText ? translateFieldError(serverText) : undefined
      if (translated) form.setError('value', { message: translated })
      else setFailure(UNAVAILABLE_TEXT)
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(submit)}
      className="grid content-start gap-4 rounded-box border border-line bg-surface p-4"
    >
      {failure && <Note tone="danger">{failure}</Note>}
      <Field label={label} hint={hint} error={form.formState.errors.value?.message}>
        <input
          className={controlClass}
          type={type}
          autoComplete={autoComplete}
          {...form.register('value')}
        />
      </Field>
      <Button type="submit" pending={form.formState.isSubmitting} className="justify-self-start">
        {submitLabel}
      </Button>
    </form>
  )
}
