import { Link } from '@tanstack/react-router'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { Button, buttonVariants } from '@/shared/ui/Button'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Skeleton } from '@/shared/ui/Skeleton'
import { useCart, useRemoveItem, useSetQuantity } from '../hooks'
import { useCheckout } from '../hooks/useCheckout'
import { CartLine } from './CartLine'
import { CartTotalBar } from './CartTotalBar'

const UNCERTAIN_TEXT =
  'Não sabemos se o pedido foi criado. Tente de novo sem mudar o carrinho: se ele já existe, você recebe o mesmo pedido.'

function itemsLabel(count: number): string {
  return count === 1 ? '1 item' : `${count} itens`
}

function removedText(count: number): string {
  return count === 1
    ? '1 item saiu do catálogo e foi tirado do carrinho. Confira e finalize de novo.'
    : `${count} itens saíram do catálogo e foram tirados do carrinho. Confira e finalize de novo.`
}

export function CartPage() {
  const cart = useCart()
  const setQuantity = useSetQuantity()
  const remove = useRemoveItem()
  const checkout = useCheckout()
  const showSkeleton = useDelayedFlag(cart.isPending)
  const locked = checkout.locked

  const notices = (
    <>
      {checkout.status === 'phantoms-removed' && (
        <Note tone="warning">{removedText(checkout.removedCount)}</Note>
      )}
      {checkout.status === 'uncertain' && <Note tone="warning">{UNCERTAIN_TEXT}</Note>}
      {checkout.failure && <Note tone="danger">{checkout.failure}</Note>}
      {(setQuantity.isError || remove.isError) && (
        <Note tone="danger">
          Não deu para mudar o carrinho. Os itens abaixo são os que ficaram salvos.
        </Note>
      )}
    </>
  )

  const finalizeButton = (
    <Button
      variant="primary"
      block
      pending={checkout.status === 'sending'}
      onClick={checkout.finalize}
    >
      {checkout.status === 'uncertain' ? 'Tentar de novo' : 'Finalizar compra'}
    </Button>
  )

  if (cart.isError && !cart.data) {
    return (
      <>
        <PageHeader title="Carrinho" />
        <ErrorBlock
          prominent
          title="O carrinho não carregou"
          text="O serviço do carrinho não respondeu. Tente de novo em instantes."
          onRetry={() => void cart.refetch()}
        />
      </>
    )
  }

  if (cart.isPending) {
    return (
      <>
        <PageHeader title="Carrinho" />
        {showSkeleton && (
          <div aria-busy="true" className="grid gap-3">
            <Skeleton className="h-20 rounded-box" />
            <Skeleton className="h-20 rounded-box" />
          </div>
        )}
      </>
    )
  }

  const { items, total } = cart.data
  const count = items.reduce((sum, item) => sum + item.quantity, 0)

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Carrinho" />
        {notices}
        <div className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
          <h2 className="text-lg font-semibold">Seu carrinho está vazio</h2>
          <p className="text-muted">Os produtos que você adicionar aparecem aqui.</p>
          <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
            Ver catálogo
          </Link>
        </div>
      </>
    )
  }

  return (
    <div className="pb-36 sm:pb-0">
      <PageHeader title="Carrinho" subtitle={itemsLabel(count)} />
      <div className="grid gap-4">
        {notices}
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_288px]">
          <ul aria-label="Itens do carrinho" className="rounded-box border border-line bg-surface">
            {items.map((item) => (
              <CartLine
                key={item.productId}
                item={item}
                locked={locked}
                onQuantityChange={(quantity) =>
                  setQuantity.mutate({ productId: item.productId, quantity })
                }
                onRemove={() => remove.mutate(item.productId)}
              />
            ))}
          </ul>
          <CartTotalBar total={total}>{finalizeButton}</CartTotalBar>
        </div>
      </div>
    </div>
  )
}
