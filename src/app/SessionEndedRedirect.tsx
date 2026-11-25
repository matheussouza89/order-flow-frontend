import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { onSessionEnded } from '@/features/auth'

export function SessionEndedRedirect() {
  const router = useRouter()
  useEffect(
    () =>
      onSessionEnded(() => {
        const volta = router.state.location.href
        void router.navigate({ to: '/entrar', search: { motivo: 'sessao', volta } })
      }),
    [router],
  )
  return null
}
