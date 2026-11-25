import { createFileRoute, notFound } from '@tanstack/react-router'
import { AddToCartButton } from '@/features/cart'
import { productQuery, ProductDetailPage } from '@/features/catalog'
import { toApiFailure } from '@/shared/api/failure'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'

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
  errorComponent: ({ reset }) => (
    <ErrorBlock
      prominent
      title="Não deu para carregar o produto"
      text="O catálogo não respondeu. Tente de novo em instantes."
      onRetry={reset}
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
