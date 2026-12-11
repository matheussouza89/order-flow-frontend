import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { AddToCartButton } from '@/features/cart'
import { CATALOG_SEARCH_DEFAULTS, CatalogPage, catalogSearchSchema } from '@/features/catalog'

export const Route = createFileRoute('/(loja)/')({
  validateSearch: catalogSearchSchema,
  search: { middlewares: [stripSearchParams(CATALOG_SEARCH_DEFAULTS)] },
  component: CatalogRoute,
})

function CatalogRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <CatalogPage
      search={search}
      onSearchChange={(next, options) => void navigate({ search: next, replace: options?.replace })}
      renderAction={(product) => <AddToCartButton product={product} variant="card" />}
    />
  )
}
