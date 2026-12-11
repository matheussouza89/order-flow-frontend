import { useQuery } from '@tanstack/react-query'
import { useId, type ReactNode } from 'react'
import type { ProductResponse } from '@/shared/api/types'
import { useBeyondLastPage } from '@/shared/lib/useBeyondLastPage'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { cn } from '@/shared/lib/utils'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { controlClass } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Pager } from '@/shared/ui/Pager'
import { productsQuery } from '../api'
import { CATALOG_SORTS, SORT_LABELS, type CatalogSearch, type CatalogSort } from '../schemas'
import { CatalogSkeleton } from './CatalogSkeleton'
import { ProductCard } from './ProductCard'

type CatalogPageProps = {
  search: CatalogSearch
  onSearchChange: (search: CatalogSearch, options?: { replace: boolean }) => void
  renderAction?: (product: ProductResponse) => ReactNode
}

function SortSelect({
  value,
  onChange,
}: {
  value: CatalogSort
  onChange: (sort: CatalogSort) => void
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
        onChange={(event) => onChange(event.target.value as CatalogSort)}
        className={cn(controlClass, 'sm:min-w-48')}
      >
        {CATALOG_SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>
    </div>
  )
}

export function CatalogPage({ search, onSearchChange, renderAction }: CatalogPageProps) {
  const query = useQuery(productsQuery(search))
  const beyondLast = useBeyondLastPage(search.page, query.data, !query.isPlaceholderData, (page) =>
    onSearchChange({ ...search, page }, { replace: true }),
  )
  const showSkeleton = useDelayedFlag(query.isPending)
  const products = query.data?.content ?? []

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="Os produtos não carregaram"
          text="O catálogo não respondeu. Tente de novo em instantes."
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (query.isPending || beyondLast) return showSkeleton ? <CatalogSkeleton /> : null
    if (products.length === 0) {
      return (
        <p className="rounded-box border border-line bg-surface px-6 py-8 text-lg font-semibold">
          Nenhum produto ainda
        </p>
      )
    }
    return (
      <div
        data-testid="grade-produtos"
        aria-busy={query.isPlaceholderData}
        className={cn(
          'grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3',
          query.isPlaceholderData && 'opacity-50',
        )}
      >
        {products.map((product) => (
          <ProductCard key={product.id} product={product} action={renderAction?.(product)} />
        ))}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Catálogo"
        actions={
          <SortSelect value={search.sort} onChange={(sort) => onSearchChange({ page: 1, sort })} />
        }
      />
      {content()}
      <Pager
        page={search.page}
        totalPages={query.data?.totalPages ?? 0}
        onChange={(page) => onSearchChange({ ...search, page })}
        label="Páginas de produtos"
        busy={query.isPlaceholderData}
      />
    </>
  )
}
