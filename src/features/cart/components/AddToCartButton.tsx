import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useSession } from '@/features/auth'
import type { ProductResponse } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { showSuccess } from '@/shared/ui/Toaster'
import { rememberAddIntent } from '../addIntent'
import { useCheckoutLocked } from '../checkoutState'
import { useAddToCart } from '../hooks'

type AddToCartButtonProps = {
  product: ProductResponse
  quantity?: number
  variant: 'card' | 'detail'
}

export function AddToCartButton({ product, quantity = 1, variant }: AddToCartButtonProps) {
  const session = useSession()
  const navigate = useNavigate()
  const href = useRouterState({ select: (state) => state.location.href })
  const add = useAddToCart()
  const locked = useCheckoutLocked()

  if (session?.role === 'ADMIN') return null

  function handleClick() {
    if (!session) {
      rememberAddIntent({ productId: product.id, quantity, productName: product.name })
      void navigate({ to: '/entrar', search: { motivo: 'carrinho', volta: href } })
      return
    }
    add.mutate(
      { productId: product.id, quantity },
      {
        onSuccess: () => {
          if (variant === 'card') {
            showSuccess(`${product.name} adicionado ao carrinho`, {
              label: 'Ver carrinho',
              onClick: () => void navigate({ to: '/carrinho' }),
            })
          }
        },
      },
    )
  }

  const button = (
    <Button
      variant={variant === 'detail' ? 'primary' : 'secondary'}
      block={variant === 'card'}
      pending={add.isPending}
      disabled={locked}
      aria-label={variant === 'card' ? `Adicionar ao carrinho: ${product.name}` : undefined}
      onClick={handleClick}
    >
      Adicionar ao carrinho
    </Button>
  )

  if (variant === 'card') {
    return (
      <>
        {button}
        {add.isError && (
          <p role="alert" className="mt-2 text-sm text-danger-mark">
            Não deu para adicionar. Tente de novo.
          </p>
        )}
      </>
    )
  }

  return (
    <div className="grid w-full gap-3 sm:w-auto">
      {button}
      {add.isSuccess && (
        <div className="flex items-center justify-between gap-4 text-[15px]">
          <span className="flex items-center gap-2 before:size-2.5 before:bg-success-mark before:content-['']">
            Adicionado ao carrinho
          </span>
          <Link to="/carrinho" className="text-accent underline underline-offset-3">
            Ver carrinho
          </Link>
        </div>
      )}
      {add.isError && (
        <p role="alert" className="text-sm text-danger-mark">
          Não deu para adicionar. Tente de novo.
        </p>
      )}
    </div>
  )
}
