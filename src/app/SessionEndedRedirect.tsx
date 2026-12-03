import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { onSessionEnded } from '@/features/auth'

const PROTECTED_PREFIXES = ['/carrinho', '/pedidos', '/conta', '/admin']

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export function SessionEndedRedirect() {
  const router = useRouter()
  useEffect(
    () =>
      onSessionEnded(() => {
        const { pathname, href: volta } = router.state.location
        if (!isProtected(pathname)) return
        void router.navigate({ to: '/entrar', search: { motivo: 'sessao', volta } })
      }),
    [router],
  )
  return null
}
