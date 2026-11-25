import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useSession } from '@/features/auth'
import { showSuccess } from '@/shared/ui/Toaster'
import { takeAddIntent } from '../addIntent'
import { useAddToCart } from '../hooks'

export function ResumeAddIntent() {
  const session = useSession()
  const navigate = useNavigate()
  const { mutate } = useAddToCart()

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
      },
    )
  }, [session, mutate, navigate])

  return null
}
