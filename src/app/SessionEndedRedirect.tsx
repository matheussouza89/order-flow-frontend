import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { onSessionEnded } from '@/features/auth'

export function SessionEndedRedirect() {
  const router = useRouter()
  useEffect(
    () =>
      onSessionEnded(() => {
        const { pathname, href: volta } = router.state.location
        if (pathname === '/entrar' || pathname === '/criar-conta') return
        void router.navigate({ to: '/entrar', search: { motivo: 'sessao', volta } })
      }),
    [router],
  )
  return null
}
