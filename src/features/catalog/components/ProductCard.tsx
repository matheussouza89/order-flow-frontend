import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { ProductResponse } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { ProductPlate } from './ProductPlate'

type ProductCardProps = { product: ProductResponse; action?: ReactNode }

export function ProductCard({ product, action }: ProductCardProps) {
  return (
    <article className="grid grid-cols-[96px_1fr] gap-3 overflow-hidden rounded-box border border-line bg-surface p-3 transition-[transform,border-color] duration-150 sm:flex sm:flex-col sm:gap-0 sm:p-0 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-line-hover">
      <ProductPlate name={product.name} size="card" />
      <div className="grid min-w-0 content-start gap-1 sm:gap-2 sm:px-4 sm:pt-3">
        <Link
          to="/produtos/$productId"
          params={{ productId: product.id }}
          className="font-semibold underline-offset-3 hover:underline"
        >
          {product.name}
        </Link>
        <p
          data-testid="descricao"
          data-empty={product.description ? undefined : 'true'}
          className="line-clamp-2 min-h-[2lh] text-sm text-muted"
        >
          {product.description ?? ''}
        </p>
        <span className="num font-cond text-[22px] leading-tight font-bold">
          {formatMoney(product.price)}
        </span>
      </div>
      {action && <div className="col-span-2 sm:mt-auto sm:px-4 sm:pt-2 sm:pb-4">{action}</div>}
    </article>
  )
}
