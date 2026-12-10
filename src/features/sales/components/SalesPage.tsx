import { useQuery } from '@tanstack/react-query'
import { describeFailure } from '@/shared/api/failure'
import { formatClock, todayInSaoPaulo } from '@/shared/lib/dates'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/Button'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Skeleton } from '@/shared/ui/Skeleton'
import { dailySalesQuery, topProductsQuery } from '../api'
import { resolvePeriod } from '../schemas'
import type { SalesSearch } from '../search'
import { salesSummary } from '../summary'
import { PeriodForm } from './PeriodForm'
import { RebuildPanel } from './RebuildPanel'
import { SalesChart } from './SalesChart'
import { SalesSummary } from './SalesSummary'
import { TopProducts } from './TopProducts'

type SalesPageProps = { search: SalesSearch; onSearchChange: (search: SalesSearch) => void }

export function SalesPage({ search, onSearchChange }: SalesPageProps) {
  const period = resolvePeriod(search, todayInSaoPaulo())
  const daily = useQuery(dailySalesQuery(period.from, period.to))
  const top = useQuery(topProductsQuery())
  const showSkeleton = useDelayedFlag(daily.isPending)
  const readAt = daily.dataUpdatedAt
  const refreshing = daily.isFetching || top.isFetching

  function refresh() {
    void daily.refetch()
    void top.refetch()
  }

  function periodContent() {
    if (daily.isError && !daily.data) {
      return (
        <ErrorBlock
          prominent
          title="As vendas do período não carregaram"
          text={describeFailure(daily.error, 'O serviço de pedidos não respondeu.')}
          onRetry={() => void daily.refetch()}
        />
      )
    }
    if (daily.isPending) {
      return showSkeleton ? <Skeleton className="h-80 rounded-box" /> : null
    }
    return (
      <div
        aria-busy={daily.isPlaceholderData || undefined}
        className={cn('grid grid-cols-1 gap-4', daily.isPlaceholderData && 'opacity-60')}
      >
        {daily.isError && (
          <Note tone="warning">
            {`Não deu para atualizar. Os números são de ${formatClock(daily.dataUpdatedAt)}.`}
          </Note>
        )}
        <SalesSummary summary={salesSummary(daily.data)} days={daily.data.length} />
        <div className="rounded-box border border-line bg-surface p-4">
          <SalesChart days={daily.data} />
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Vendas"
        subtitle="Pedidos confirmados, enviados e entregues"
        actions={
          <>
            {readAt > 0 && (
              <span aria-live="polite" className="num text-sm text-muted">
                Lido às {formatClock(readAt)}
              </span>
            )}
            <Button size="sm" pending={refreshing} onClick={refresh}>
              Atualizar
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-6">
        <div className="grid gap-3">
          <PeriodForm
            key={`${period.from}:${period.to}`}
            period={period}
            onApply={({ from, to }) => onSearchChange({ de: from, ate: to })}
          />
          <p className="text-sm text-muted">
            Pedidos confirmados levam alguns segundos para entrar nos números, e um cancelamento
            pode mudar um dia que já passou.
          </p>
        </div>
        {periodContent()}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_minmax(0,22rem)]">
          <TopProducts />
          <RebuildPanel />
        </div>
      </div>
    </>
  )
}
