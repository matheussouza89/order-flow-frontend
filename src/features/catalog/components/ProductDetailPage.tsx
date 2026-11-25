import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import type { ProductResponse } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { QuantityControl } from '@/shared/ui/QuantityControl'
import { productQuery } from '../api'
import { ProductPlate } from './ProductPlate'

type ProductDetailPageProps = {
  productId: string
  renderAction?: (product: ProductResponse, quantity: number) => ReactNode
}

export function ProductDetailPage({ productId, renderAction }: ProductDetailPageProps) {
  const { data: product } = useQuery(productQuery(productId))
  const [quantity, setQuantity] = useState(1)
  if (!product) return null
  return (
    <div className="grid gap-4">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center justify-self-start text-[15px] text-accent underline decoration-[#a9bce6] underline-offset-3 hover:decoration-current"
      >
        Voltar ao catálogo
      </Link>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <ProductPlate name={product.name} size="detail" />
        <div className="grid content-start gap-4">
          <h1 className="font-cond text-[28px] leading-[1.1] font-bold lg:text-[32px]">
            {product.name}
          </h1>
          <span className="num font-cond text-[28px] font-bold lg:text-[32px]">
            {formatMoney(product.price)}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <QuantityControl value={quantity} onChange={setQuantity} label="Quantidade" />
            {renderAction?.(product, quantity)}
          </div>
          {product.description && <p className="max-w-[62ch]">{product.description}</p>}
        </div>
      </div>
    </div>
  )
}
