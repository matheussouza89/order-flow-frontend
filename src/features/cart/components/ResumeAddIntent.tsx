import { useNavigate, useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useSession } from '@/features/auth'
import { Note } from '@/shared/ui/Note'
import { showSuccess } from '@/shared/ui/Toaster'
import { takeAddIntent } from '../addIntent'
import { useAddToCart } from '../hooks'

export function ResumeAddIntent() {
  const session = useSession()
  const navigate = useNavigate()
  const router = useRouter()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { mutate } = useAddToCart()
  const [failed, setFailed] = useState<{ productName: string; pathname: string } | null>(null)

  useEffect(() => {
    if (session?.role !== 'USER') return
    const intent = takeAddIntent()
    if (!intent) return
    mutate(
      { productId: intent.productId, quantity: intent.quantity },
      {
        onSuccess: () =>
          showSuccess(`${intent.productName} adicionado ao carrinho`, {
            label: 'Ver carrinho',
            onClick: () => void navigate({ to: '/carrinho' }),
          }),
        onError: () =>
          setFailed({
            productName: intent.productName,
            pathname: router.latestLocation.pathname,
          }),
      },
    )
  }, [session, mutate, navigate, router])

  if (!failed || failed.pathname !== pathname) return null
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <Note tone="danger">
        {`Não deu para pôr ${failed.productName} no carrinho. Tente de novo pelo catálogo.`}
      </Note>
    </div>
  )
}
