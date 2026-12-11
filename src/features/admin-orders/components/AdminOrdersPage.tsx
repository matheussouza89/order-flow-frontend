import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { paymentSnapshotQuery, paymentViewOf, type PaymentView } from '@/features/payments'
import { describeFailure } from '@/shared/api/failure'
import type { OrderResponse, PaymentResponse } from '@/shared/api/types'
import { formatDayTime } from '@/shared/lib/dates'
import { shortId } from '@/shared/lib/ids'
import { formatMoney } from '@/shared/lib/money'
import { useBeyondLastPage } from '@/shared/lib/useBeyondLastPage'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { cn } from '@/shared/lib/utils'
import { dataColumns, DataTable } from '@/shared/ui/DataTable'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { controlClass } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Pager } from '@/shared/ui/Pager'
import { Skeleton } from '@/shared/ui/Skeleton'
import { orderStatusView, paymentStatusView, type StatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { adminOrdersQuery } from '../api'
import { ADMIN_ORDER_SORTS, type AdminOrderSort, type AdminOrdersSearch } from '../search'
import { OrderActions } from './OrderActions'

type AdminOrdersPageProps = {
  search: AdminOrdersSearch
  onSearchChange: (search: AdminOrdersSearch, options?: { replace: boolean }) => void
}

type RowPayment = PaymentView | 'loading'

type OrderRow = { order: OrderResponse; payment: RowPayment | null }

const SORT_LABELS: Record<AdminOrderSort, string> = {
  recentes: 'Mais novos',
  status: 'Por status',
}

const PAYMENT_MARKERS: Record<RowPayment, StatusView & { spinning?: boolean }> = {
  loading: { label: 'Consultando', color: 'processing', hollow: true, spinning: true },
  processing: paymentStatusView('PENDING'),
  'no-answer': paymentStatusView('PENDING'),
  approved: paymentStatusView('APPROVED'),
  declined: paymentStatusView('DECLINED'),
  failed: paymentStatusView('FAILED'),
  unavailable: { label: 'Indisponível', color: 'pending', hollow: true },
  'no-payment': { label: 'Sem pagamento', color: 'cancelled', hollow: true },
}

function rowPayment(query: UseQueryResult<PaymentResponse | null>): RowPayment {
  if (query.isPending) return 'loading'
  if (query.isError && query.data === undefined) return 'unavailable'
  return paymentViewOf(query.data ?? null)
}

const helper = dataColumns<OrderRow>()

const columns = helper.columns([
  helper.display({
    id: 'pedido',
    header: 'Pedido',
    cell: ({ row }) => (
      <Link
        to="/admin/pedidos/$orderId"
        params={{ orderId: row.original.order.id }}
        aria-label={`Pedido ${shortId(row.original.order.id)}`}
        className="font-mono text-sm text-accent underline-offset-4 hover:underline"
      >
        {shortId(row.original.order.id)}
      </Link>
    ),
  }),
  helper.display({
    id: 'feito-em',
    header: 'Feito em',
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{formatDayTime(row.original.order.createdAt)}</span>
    ),
  }),
  helper.display({
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusMarker {...orderStatusView(row.original.order.status)} />,
  }),
  helper.display({
    id: 'pagamento',
    header: 'Pagamento',
    cell: ({ row }) =>
      row.original.payment ? (
        <StatusMarker {...PAYMENT_MARKERS[row.original.payment]} />
      ) : (
        <span className="text-muted">—</span>
      ),
  }),
  helper.display({
    id: 'total',
    header: 'Total',
    meta: { align: 'right' },
    cell: ({ row }) => formatMoney(row.original.order.total),
  }),
  helper.display({
    id: 'acoes',
    header: 'Ações',
    meta: { actions: true },
    cell: ({ row }) => (
      <OrderActions inRow order={row.original.order} payment={row.original.payment ?? 'loading'} />
    ),
  }),
])

function SortSelect({
  value,
  onChange,
}: {
  value: AdminOrderSort
  onChange: (sort: AdminOrderSort) => void
}) {
  const id = useId()
  return (
    <div className="grid w-full gap-1.5 sm:w-auto">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        Ordenar por
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as AdminOrderSort)}
        className={cn(controlClass, 'sm:min-w-44')}
      >
        {ADMIN_ORDER_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>
    </div>
  )
}

export function AdminOrdersPage({ search, onSearchChange }: AdminOrdersPageProps) {
  const query = useQuery(adminOrdersQuery(search))
  const beyondLast = useBeyondLastPage(search.page, query.data, !query.isPlaceholderData, (page) =>
    onSearchChange({ ...search, page }, { replace: true }),
  )
  const showSkeleton = useDelayedFlag(query.isPending)
  const orders = query.data?.content ?? []
  const confirmed = orders.filter((order) => order.status === 'CONFIRMED')
  const payments = useQueries({
    queries: confirmed.map((order) => paymentSnapshotQuery(order.id)),
  })
  const paymentByOrder = new Map(
    confirmed.map((order, index) => [order.id, rowPayment(payments[index]!)]),
  )
  const rows: OrderRow[] = orders.map((order) => ({
    order,
    payment: paymentByOrder.get(order.id) ?? null,
  }))

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="Os pedidos não carregaram"
          text={describeFailure(query.error, 'O serviço de pedidos não respondeu.')}
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (query.isPending || beyondLast) {
      return showSkeleton ? (
        <div aria-busy="true" className="grid gap-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 rounded-box" />
          ))}
        </div>
      ) : null
    }
    return (
      <DataTable
        caption="Pedidos"
        columns={columns}
        data={rows}
        getRowId={(row) => row.order.id}
        busy={query.isPlaceholderData}
        empty={
          <div className="grid gap-2 rounded-box border border-line bg-surface px-6 py-8">
            <h2 className="text-lg font-semibold">Nenhum pedido ainda</h2>
            <p className="text-muted">
              Os pedidos dos clientes aparecem aqui assim que são feitos.
            </p>
          </div>
        }
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Pedidos"
        subtitle="De todos os clientes"
        actions={
          <SortSelect
            value={search.ordem}
            onChange={(ordem) => onSearchChange({ page: 1, ordem })}
          />
        }
      />
      {content()}
      <Pager
        page={search.page}
        totalPages={query.data?.totalPages ?? 0}
        onChange={(page) => onSearchChange({ ...search, page })}
        label="Páginas de pedidos"
        busy={query.isPlaceholderData}
      />
    </>
  )
}
