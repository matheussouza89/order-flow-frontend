import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { OrderResponse } from '@/shared/api/types'
import { formatDayTime } from '@/shared/lib/dates'
import { shortId } from '@/shared/lib/ids'
import { formatMoney } from '@/shared/lib/money'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui/Button'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Pager } from '@/shared/ui/Pager'
import { Skeleton } from '@/shared/ui/Skeleton'
import { orderStatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { ordersQuery } from '../api'

type OrdersListPageProps = { page: number; onPageChange: (page: number) => void }

export function itemsSummary(order: OrderResponse): string {
  const [first, ...rest] = order.items
  if (!first) return ''
  if (rest.length === 0) return first.productName
  return `${first.productName} e mais ${rest.length} ${rest.length === 1 ? 'item' : 'itens'}`
}

function countLabel(total: number): string {
  return total === 1 ? '1 pedido' : `${total} pedidos`
}

function OrderLink({ order, className }: { order: OrderResponse; className?: string }) {
  return (
    <Link
      to="/pedidos/$orderId"
      params={{ orderId: order.id }}
      aria-label={`Pedido ${shortId(order.id)}`}
      className={cn(
        'font-mono text-sm text-accent after:absolute after:inset-0 after:content-[""]',
        className,
      )}
    >
      {shortId(order.id)}
    </Link>
  )
}

function OrdersTable({ orders }: { orders: OrderResponse[] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-line text-left text-[13px] text-muted">
          <th scope="col" className="px-4 py-2 font-medium">
            Pedido
          </th>
          <th scope="col" className="px-4 py-2 font-medium">
            Feito em
          </th>
          <th scope="col" className="px-4 py-2 font-medium">
            Itens
          </th>
          <th scope="col" className="px-4 py-2 font-medium">
            Status
          </th>
          <th scope="col" className="px-4 py-2 text-right font-medium">
            Total
          </th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr
            key={order.id}
            className="relative not-first:border-t not-first:border-line-soft hover:bg-bg"
          >
            <td className="px-4 py-3">
              <OrderLink order={order} />
            </td>
            <td className="px-4 py-3 whitespace-nowrap">{formatDayTime(order.createdAt)}</td>
            <td className="px-4 py-3">{itemsSummary(order)}</td>
            <td className="px-4 py-3">
              <StatusMarker {...orderStatusView(order.status)} />
            </td>
            <td className="num px-4 py-3 text-right whitespace-nowrap">
              {formatMoney(order.total)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function OrdersList({ orders }: { orders: OrderResponse[] }) {
  return (
    <ul aria-label="Pedidos">
      {orders.map((order) => (
        <li
          key={order.id}
          className="relative grid gap-0.5 px-4 py-3 not-first:border-t not-first:border-line-soft"
        >
          <div className="flex items-center justify-between gap-2">
            <OrderLink order={order} />
            <StatusMarker {...orderStatusView(order.status)} />
          </div>
          <span className="text-sm">{itemsSummary(order)}</span>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">{formatDayTime(order.createdAt)}</span>
            <span className="num font-semibold">{formatMoney(order.total)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function OrdersListPage({ page, onPageChange }: OrdersListPageProps) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const query = useQuery(ordersQuery(page))
  const showSkeleton = useDelayedFlag(query.isPending)
  const orders = query.data?.content ?? []

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="Seus pedidos não carregaram"
          text="O serviço de pedidos não respondeu. Seus pedidos continuam guardados."
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (query.isPending) {
      return showSkeleton ? (
        <div aria-busy="true" className="grid gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-12 rounded-box" />
          ))}
        </div>
      ) : null
    }
    if (orders.length === 0) {
      return (
        <div className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
          <h2 className="text-lg font-semibold">Você ainda não fez nenhum pedido</h2>
          <p className="text-muted">Os pedidos aparecem aqui assim que você finaliza uma compra.</p>
          <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
            Ver catálogo
          </Link>
        </div>
      )
    }
    return (
      <div
        aria-busy={query.isPlaceholderData}
        className={cn(
          'overflow-x-auto rounded-box border border-line bg-surface transition-opacity',
          query.isPlaceholderData && 'opacity-50',
        )}
      >
        {mobile ? <OrdersList orders={orders} /> : <OrdersTable orders={orders} />}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Meus pedidos"
        subtitle={query.data ? countLabel(query.data.totalElements) : undefined}
      />
      {content()}
      <Pager
        page={page}
        totalPages={query.data?.totalPages ?? 0}
        onChange={onPageChange}
        label="Páginas de pedidos"
        busy={query.isPlaceholderData}
      />
    </>
  )
}
