import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { describeFailure, toApiFailure } from '@/shared/api/failure'
import type { ProductResponse } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { showSuccess } from '@/shared/ui/Toaster'
import { deleteProduct, refreshProducts } from '../api'

type DeleteProductButtonProps = {
  product: ProductResponse
  onDeleted?: () => void
  inRow?: boolean
}

const EFFECT_TEXT =
  'A exclusão é definitiva. O produto sai do catálogo e dos carrinhos de quem o tinha. Pedidos já feitos não mudam.'

export function DeleteProductButton({
  product,
  onDeleted,
  inRow = false,
}: DeleteProductButtonProps) {
  const queryClient = useQueryClient()
  const running = useRef(false)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  function finish() {
    refreshProducts(queryClient, product.id)
    showSuccess('Produto excluído')
    setOpen(false)
    onDeleted?.()
  }

  async function confirm() {
    if (running.current) return
    running.current = true
    setPending(true)
    setFailure(null)
    try {
      await deleteProduct(product.id)
      finish()
    } catch (error) {
      const result = toApiFailure(error)
      if (result.kind === 'http' && result.status === 404) finish()
      else setFailure(describeFailure(error, 'Não deu para excluir o produto. Tente de novo.'))
    } finally {
      running.current = false
      setPending(false)
    }
  }

  return (
    <>
      <Button
        variant="danger"
        size="sm"
        aria-label={inRow ? `Excluir: ${product.name}` : undefined}
        onClick={() => {
          setFailure(null)
          setOpen(true)
        }}
      >
        {inRow ? 'Excluir' : 'Excluir produto'}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Excluir ${product.name}?`}
        description={
          <>
            {EFFECT_TEXT}
            {failure && <span className="mt-3 block text-danger-text">{failure}</span>}
          </>
        }
        keepLabel="Manter produto"
        confirmLabel="Excluir produto"
        onConfirm={() => void confirm()}
        pending={pending}
      />
    </>
  )
}
