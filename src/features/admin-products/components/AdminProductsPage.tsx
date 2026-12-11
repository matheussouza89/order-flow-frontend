import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { describeFailure } from '@/shared/api/failure'
import type { ProductResponse } from '@/shared/api/types'
import { formatDayTime } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { useBeyondLastPage } from '@/shared/lib/useBeyondLastPage'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { buttonVariants } from '@/shared/ui/Button'
import { dataColumns, DataTable } from '@/shared/ui/DataTable'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Pager } from '@/shared/ui/Pager'
import { Skeleton } from '@/shared/ui/Skeleton'
import { adminProductsQuery } from '../api'
import { DeleteProductButton } from './DeleteProductButton'

type AdminProductsPageProps = {
  page: number
  onPageChange: (page: number, options?: { replace: boolean }) => void
}

const helper = dataColumns<ProductResponse>()

const columns = helper.columns([
  helper.accessor('name', { header: 'Nome' }),
  helper.display({
    id: 'preco',
    header: 'Preço',
    meta: { align: 'right' },
    cell: ({ row }) => formatMoney(row.original.price),
  }),
  helper.display({
    id: 'alterado-em',
    header: 'Alterado em',
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{formatDayTime(row.original.updatedAt)}</span>
    ),
  }),
  helper.display({
    id: 'acoes',
    header: 'Ações',
    meta: { actions: true },
    cell: ({ row }) => (
      <>
        <Link
          to="/admin/produtos/$productId"
          params={{ productId: row.original.id }}
          aria-label={`Editar: ${row.original.name}`}
          className={buttonVariants({ size: 'sm' })}
        >
          Editar
        </Link>
        <DeleteProductButton product={row.original} inRow />
      </>
    ),
  }),
])

function NewProductLink() {
  return (
    <Link to="/admin/produtos/novo" className={buttonVariants({ variant: 'primary' })}>
      Novo produto
    </Link>
  )
}

export function AdminProductsPage({ page, onPageChange }: AdminProductsPageProps) {
  const query = useQuery(adminProductsQuery(page))
  const beyondLast = useBeyondLastPage(page, query.data, !query.isPlaceholderData, (next) =>
    onPageChange(next, { replace: true }),
  )
  const showSkeleton = useDelayedFlag(query.isPending)

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="Os produtos não carregaram"
          text={describeFailure(query.error, 'O serviço de produtos não respondeu.')}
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
        caption="Produtos"
        columns={columns}
        data={query.data.content}
        getRowId={(product) => product.id}
        busy={query.isPlaceholderData}
        empty={
          <div className="grid justify-items-start gap-3 rounded-box border border-line bg-surface px-6 py-8">
            <h2 className="text-lg font-semibold">Nenhum produto ainda</h2>
            <p className="text-muted">O que você cadastrar aqui aparece no catálogo da loja.</p>
            <NewProductLink />
          </div>
        }
      />
    )
  }

  return (
    <>
      <PageHeader title="Produtos" actions={<NewProductLink />} />
      {content()}
      <Pager
        page={page}
        totalPages={query.data?.totalPages ?? 0}
        onChange={onPageChange}
        label="Páginas de produtos"
        busy={query.isPlaceholderData}
      />
    </>
  )
}
