import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { describeFailure } from '@/shared/api/failure'
import type { NotificationResponse, NotificationState } from '@/shared/api/types'
import { formatDayTime } from '@/shared/lib/dates'
import { shortId } from '@/shared/lib/ids'
import { useBeyondLastPage } from '@/shared/lib/useBeyondLastPage'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { CopyButton } from '@/shared/ui/CopyButton'
import { dataColumns, DataTable } from '@/shared/ui/DataTable'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Pager } from '@/shared/ui/Pager'
import { Skeleton } from '@/shared/ui/Skeleton'
import { notificationStatusView, orderStatusView } from '@/shared/ui/status'
import { notificationsQuery, showsLastError } from '../api'
import { NOTIFICATION_SLUGS, type NotificationsSearch } from '../search'
import { ImportContactsPanel } from './ImportContactsPanel'
import { StateButtons } from './StateButtons'

type NotificationsPageProps = {
  search: NotificationsSearch
  onSearchChange: (search: NotificationsSearch, options?: { replace: boolean }) => void
}

const helper = dataColumns<NotificationResponse>()

const orderColumn = helper.display({
  id: 'pedido',
  header: 'Pedido',
  cell: ({ row }) => (
    <span className="inline-flex flex-wrap items-center gap-3">
      <Link
        to="/admin/pedidos/$orderId"
        params={{ orderId: row.original.orderId }}
        aria-label={`Pedido ${shortId(row.original.orderId)}`}
        className="font-mono text-sm text-accent underline-offset-4 hover:underline"
      >
        {shortId(row.original.orderId)}
      </Link>
      <CopyButton value={row.original.orderId} />
    </span>
  ),
})

const noticeColumn = helper.display({
  id: 'aviso',
  header: 'Aviso',
  cell: ({ row }) => orderStatusView(row.original.orderStatus).label,
})

const attemptsColumn = helper.accessor('attempts', {
  header: 'Tentativas',
  meta: { align: 'right' },
})

const lastErrorColumn = helper.display({
  id: 'ultimo-erro',
  header: 'Último erro',
  cell: ({ row }) =>
    row.original.lastError ? (
      <span className="font-mono text-[13px] break-all">{row.original.lastError}</span>
    ) : (
      <span className="text-muted">—</span>
    ),
})

const dateColumn = helper.display({
  id: 'atualizada-em',
  header: 'Atualizada em',
  cell: ({ row }) => (
    <span className="whitespace-nowrap">{formatDayTime(row.original.updatedAt)}</span>
  ),
})

const COLUMNS_WITH_ERROR = helper.columns([
  orderColumn,
  noticeColumn,
  attemptsColumn,
  lastErrorColumn,
  dateColumn,
])

const COLUMNS = helper.columns([orderColumn, noticeColumn, attemptsColumn, dateColumn])

function columnsFor(state: NotificationState) {
  return showsLastError(state) ? COLUMNS_WITH_ERROR : COLUMNS
}

export function NotificationsPage({ search, onSearchChange }: NotificationsPageProps) {
  const state = NOTIFICATION_SLUGS[search.estado]
  const query = useQuery({
    ...notificationsQuery(state, search.page),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === state ? keepPreviousData(previous) : undefined,
  })
  const beyondLast = useBeyondLastPage(search.page, query.data, !query.isPlaceholderData, (page) =>
    onSearchChange({ ...search, page }, { replace: true }),
  )
  const showSkeleton = useDelayedFlag(query.isPending)
  const label = notificationStatusView(state).label

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="As notificações não carregaram"
          text={describeFailure(query.error, 'O serviço de avisos não respondeu.')}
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
      <>
        <DataTable
          caption={`Notificações em ${label}`}
          columns={columnsFor(state)}
          data={query.data.content}
          getRowId={(notification) => notification.id}
          busy={query.isPlaceholderData}
          empty={
            <p className="rounded-box border border-line bg-surface px-6 py-8 text-muted">
              {`Nenhuma notificação em "${label}".`}
            </p>
          }
        />
        <Pager
          page={search.page}
          totalPages={query.data.totalPages}
          onChange={(page) => onSearchChange({ ...search, page })}
          label="Páginas de notificações"
          busy={query.isPlaceholderData}
        />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Notificações" subtitle="E-mails de pedido para os clientes" />
      <div className="grid gap-6">
        <StateButtons
          current={search.estado}
          onChange={(estado) => onSearchChange({ estado, page: 1 })}
        />
        <div className="grid gap-4">{content()}</div>
        <ImportContactsPanel />
      </div>
    </>
  )
}
