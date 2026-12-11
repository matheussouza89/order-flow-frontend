import { useId } from 'react'
import { useQuery } from '@tanstack/react-query'
import { describeFailure } from '@/shared/api/failure'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import type { TopProductResponse } from '@/shared/api/types'
import { dataColumns, DataTable } from '@/shared/ui/DataTable'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { Note } from '@/shared/ui/Note'
import { Skeleton } from '@/shared/ui/Skeleton'
import { topProductsQuery } from '../api'

const helper = dataColumns<TopProductResponse>()

const columns = helper.columns([
  helper.accessor('productName', { header: 'Produto' }),
  helper.accessor('quantity', { header: 'Unidades', meta: { align: 'right' } }),
])

export function TopProducts() {
  const headingId = useId()
  const query = useQuery(topProductsQuery())
  const showSkeleton = useDelayedFlag(query.isPending)

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          title="Os mais vendidos não carregaram"
          text={describeFailure(query.error, 'O serviço de pedidos não respondeu.')}
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (query.isPending) return showSkeleton ? <Skeleton className="h-40 rounded-box" /> : null
    return (
      <>
        {query.isError && <Note tone="warning">Não deu para atualizar os mais vendidos.</Note>}
        <DataTable
          caption="Mais vendidos"
          columns={columns}
          data={query.data}
          getRowId={(product) => product.productId}
          empty={
            <p className="rounded-box border border-line bg-surface px-4 py-6 text-muted">
              Nenhuma venda ainda.
            </p>
          }
        />
      </>
    )
  }

  return (
    <section aria-labelledby={headingId} className="grid content-start gap-3">
      <div className="grid gap-1">
        <h2 id={headingId} className="text-lg font-semibold">
          Mais vendidos
        </h2>
        <p className="text-sm text-muted">
          Unidades vendidas desde o início da loja. Não segue o período acima.
        </p>
      </div>
      {content()}
    </section>
  )
}
