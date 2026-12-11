import type { OrderResponse } from '@/shared/api/types'
import { formatMoney } from '@/shared/lib/money'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'

type OrderItemsProps = {
  order: OrderResponse
  previousPrices?: Record<string, number>
  showTotal?: boolean
}

function Was({ value, inline = false }: { value: number | undefined; inline?: boolean }) {
  if (value === undefined) return null
  if (inline) {
    return (
      <>
        <s className="text-[13px]">{formatMoney(value)}</s>{' '}
      </>
    )
  }
  return <s className="block text-[13px] text-muted">{formatMoney(value)}</s>
}

export function OrderItems({ order, previousPrices = {}, showTotal = false }: OrderItemsProps) {
  const mobile = useMediaQuery(MOBILE_QUERY)

  if (mobile) {
    return (
      <ul aria-label="Itens do pedido" className="rounded-box border border-line bg-surface">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="grid gap-0.5 px-4 py-3 not-first:border-t not-first:border-line-soft"
          >
            <span className="font-semibold">{item.productName}</span>
            <div className="flex items-end justify-between text-sm">
              <span className="text-muted">
                {item.quantity} × <Was inline value={previousPrices[item.productId]} />
                {formatMoney(item.unitPrice)}
              </span>
              <span className="num text-right">{formatMoney(item.subtotal)}</span>
            </div>
          </li>
        ))}
        {showTotal && (
          <li className="flex items-center justify-between border-t border-line-soft px-4 py-3">
            <span className="font-semibold">Total</span>
            <span className="num font-cond text-[22px] font-bold">{formatMoney(order.total)}</span>
          </li>
        )}
      </ul>
    )
  }

  return (
    <div className="overflow-x-auto rounded-box border border-line bg-surface">
      <table className="w-full border-collapse">
        <caption className="sr-only">Itens do pedido</caption>
        <thead>
          <tr className="border-b border-line text-left text-[13px] text-muted">
            <th scope="col" className="px-4 py-2 font-medium">
              Produto
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Qtd.
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Preço
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Subtotal
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="not-first:border-t not-first:border-line-soft">
              <td className="px-4 py-3">{item.productName}</td>
              <td className="num px-4 py-3 text-right">{item.quantity}</td>
              <td className="num px-4 py-3 text-right whitespace-nowrap">
                <Was value={previousPrices[item.productId]} />
                {formatMoney(item.unitPrice)}
              </td>
              <td className="num px-4 py-3 text-right whitespace-nowrap">
                {formatMoney(item.subtotal)}
              </td>
            </tr>
          ))}
          {showTotal && (
            <tr className="border-t border-line-soft font-semibold">
              <td className="px-4 py-3">Total</td>
              <td />
              <td />
              <td className="num px-4 py-3 text-right">{formatMoney(order.total)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
