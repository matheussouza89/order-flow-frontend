import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { NotFound } from '@/app/NotFound'
import { RouteError } from '@/app/RouteError'
import { ProductForm } from '@/features/admin-products'
import { productQuery } from '@/features/catalog'
import { toApiFailure } from '@/shared/api/failure'

export const Route = createFileRoute('/admin/produtos/$productId')({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(productQuery(params.productId))
      return { missing: false }
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && (failure.status === 404 || failure.status === 400)) {
        return { missing: true }
      }
      throw error
    }
  },
  errorComponent: () => (
    <RouteError
      title="Não deu para carregar o produto"
      text="O serviço de produtos não respondeu."
    />
  ),
  component: EditProductRoute,
})

function EditProductRoute() {
  const { productId } = Route.useParams()
  const { missing } = Route.useLoaderData()
  const { data: product } = useQuery({ ...productQuery(productId), enabled: !missing })
  if (missing) return <NotFound />
  if (!product) return null
  return <ProductForm key={product.id} product={product} />
}
