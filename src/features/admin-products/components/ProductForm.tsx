import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useBlocker, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { describeFailure, toApiFailure } from '@/shared/api/failure'
import type { ProductResponse } from '@/shared/api/types'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { controlClass, Field } from '@/shared/ui/Field'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { showSuccess } from '@/shared/ui/Toaster'
import { createProduct, refreshProducts, updateProduct } from '../api'
import {
  DESCRIPTION_MAX,
  formatPriceInput,
  productFormSchema,
  toProductRequest,
  translateProductError,
  type ProductFormValues,
} from '../schemas'
import { DeleteProductButton } from './DeleteProductButton'

const FIELDS = ['name', 'description', 'price'] as const

function initialValues(product?: ProductResponse): ProductFormValues {
  if (!product) return { name: '', description: '', price: '' }
  return {
    name: product.name,
    description: product.description ?? '',
    price: formatPriceInput(product.price),
  }
}

export function ProductForm({ product }: { product?: ProductResponse }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const leaving = useRef(false)
  const saving = useRef(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [gone, setGone] = useState(false)
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialValues(product),
  })
  const description = useWatch({ control: form.control, name: 'description' })
  const dirty = form.formState.isDirty
  const errors = form.formState.errors

  const blocker = useBlocker({
    shouldBlockFn: () => dirty && !leaving.current,
    enableBeforeUnload: dirty,
    withResolver: true,
  })

  function leave() {
    leaving.current = true
    void navigate({ to: '/admin/produtos' })
  }

  function showServerErrors(serverErrors: Record<string, string>): boolean {
    let shown = false
    for (const field of FIELDS) {
      const text = serverErrors[field]
      const message = text ? translateProductError(text) : undefined
      if (message) {
        form.setError(field, { message })
        shown = true
      }
    }
    return shown
  }

  async function submit(values: ProductFormValues) {
    if (saving.current) return
    saving.current = true
    setFailure(null)
    try {
      const input = toProductRequest(values)
      const saved = product ? await updateProduct(product.id, input) : await createProduct(input)
      refreshProducts(queryClient, saved.id)
      showSuccess('Produto salvo')
      leave()
    } catch (error) {
      const result = toApiFailure(error)
      if (product && result.kind === 'http' && result.status === 404) {
        setGone(true)
      } else if (!(result.kind === 'http' && showServerErrors(result.errors))) {
        setFailure(describeFailure(error, 'Não deu para salvar o produto. Tente de novo.'))
      }
    } finally {
      saving.current = false
    }
  }

  return (
    <>
      <PageHeader
        title={product ? 'Editar produto' : 'Novo produto'}
        subtitle={product?.name}
        actions={
          product && !gone ? <DeleteProductButton product={product} onDeleted={leave} /> : undefined
        }
      />
      <form
        noValidate
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
        className="grid max-w-2xl gap-4 rounded-box border border-line bg-surface p-4"
      >
        {gone && (
          <Note tone="danger">
            <p>Este produto foi excluído em outra aba. As alterações não foram salvas.</p>
            <Link
              to="/admin/produtos"
              onClick={() => {
                leaving.current = true
              }}
              className="font-medium text-accent underline underline-offset-3"
            >
              Voltar à lista
            </Link>
          </Note>
        )}
        {failure && <Note tone="danger">{failure}</Note>}
        <Field label="Nome" error={errors.name?.message}>
          <input className={controlClass} autoComplete="off" {...form.register('name')} />
        </Field>
        <Field
          label="Descrição"
          hint="Opcional."
          error={errors.description?.message}
          counter={`${description.length} de ${DESCRIPTION_MAX}`}
        >
          <textarea
            rows={6}
            className={cn(controlClass, 'h-auto py-2')}
            {...form.register('description')}
          />
        </Field>
        <Field
          label="Preço"
          hint="Em reais, com vírgula nos centavos, como 1.599,90."
          error={errors.price?.message}
          className="max-w-60"
        >
          <input
            className={controlClass}
            inputMode="decimal"
            autoComplete="off"
            {...form.register('price')}
          />
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" pending={form.formState.isSubmitting}>
            Salvar produto
          </Button>
          <Button type="button" onClick={() => void navigate({ to: '/admin/produtos' })}>
            Descartar
          </Button>
        </div>
      </form>
      <ConfirmDialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.()
        }}
        title="Sair sem salvar?"
        description="As alterações neste produto se perdem."
        keepLabel="Continuar editando"
        confirmLabel="Sair sem salvar"
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  )
}
