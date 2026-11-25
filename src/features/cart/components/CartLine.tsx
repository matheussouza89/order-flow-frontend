import { ProductPlate } from '@/features/catalog'
import type { CartItemResponse } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { QuantityControl } from '@/shared/ui/QuantityControl'

type CartLineProps = {
  item: CartItemResponse
  locked: boolean
  onQuantityChange: (quantity: number) => void
  onRemove: () => void
}

export function CartLine({ item, locked, onQuantityChange, onRemove }: CartLineProps) {
  return (
    <li className="@container grid grid-cols-[48px_1fr] gap-x-3 gap-y-2 p-3 not-first:border-t not-first:border-line-soft">
      <ProductPlate name={item.productName} size="thumb" />
      <div className="grid grid-cols-1 items-center gap-2 @md:grid-cols-[1fr_auto_auto] @md:gap-4">
        <div>
          <div className="font-semibold">{item.productName}</div>
          <div className="text-sm text-muted">{formatMoney(item.price)} cada</div>
          <button
            type="button"
            disabled={locked}
            onClick={onRemove}
            className="inline-flex min-h-8 items-center text-sm text-accent underline decoration-[#a9bce6] underline-offset-3 hover:decoration-current disabled:text-disabled"
          >
            Remover
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 @md:contents">
          <QuantityControl
            value={item.quantity}
            onChange={onQuantityChange}
            label={`Quantidade de ${item.productName}`}
            disabled={locked}
          />
          <span className="num font-semibold">{formatMoney(item.totalPrice)}</span>
        </div>
      </div>
    </li>
  )
}
