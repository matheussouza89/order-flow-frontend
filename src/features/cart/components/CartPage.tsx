import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { buttonVariants } from '@/shared/ui/Button'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Skeleton } from '@/shared/ui/Skeleton'
import { useCart, useRemoveItem, useSetQuantity } from '../hooks'
import { CartLine } from './CartLine'
import { CartTotalBar } from './CartTotalBar'

type CartPageProps = {
  locked?: boolean
  notices?: ReactNode
  finalizeButton: ReactNode
}

function itemsLabel(count: number): string {
  return count === 1 ? '1 item' : `${count} itens`
}

export function CartPage({ locked = false, notices, finalizeButton }: CartPageProps) {
  const cart = useCart()
  const setQuantity = useSetQuantity()
  const remove = useRemoveItem()
  const showSkeleton = useDelayedFlag(cart.isPending)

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
