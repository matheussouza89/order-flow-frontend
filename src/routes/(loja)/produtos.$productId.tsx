import { createFileRoute, notFound } from '@tanstack/react-router'
import { RouteError } from '@/app/RouteError'
import { AddToCartButton } from '@/features/cart'
import { productQuery, ProductDetailPage } from '@/features/catalog'
import { toApiFailure } from '@/shared/api/failure'

export const Route = createFileRoute('/(loja)/produtos/$productId')({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(productQuery(params.productId))
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && (failure.status === 404 || failure.status === 400)) {
        throw notFound()
      }
      throw error
    }
  },
  errorComponent: () => (
    <RouteError
      title="Não deu para carregar o produto"
      text="O catálogo não respondeu. Tente de novo em instantes."
    />
  ),
  component: ProductRoute,
})

function ProductRoute() {
  const { productId } = Route.useParams()
  return (
    <ProductDetailPage
      productId={productId}
      renderAction={(product, quantity) => (
        <AddToCartButton product={product} quantity={quantity} variant="detail" />
      )}
    />
  )
}
