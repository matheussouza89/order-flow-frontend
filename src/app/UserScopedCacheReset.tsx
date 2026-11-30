import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useSession } from '@/features/auth'
import { resetCheckoutState } from '@/features/cart'

const PUBLIC_KEYS = new Set(['products', 'product'])

export function UserScopedCacheReset() {
  const session = useSession()
  const queryClient = useQueryClient()
  const previous = useRef(session?.userId ?? null)

  useEffect(() => {
    const current = session?.userId ?? null
    if (previous.current === current) return
    previous.current = current
    resetCheckoutState()
    void queryClient.resetQueries({
      predicate: (query) => !PUBLIC_KEYS.has(String(query.queryKey[0])),
    })
  }, [session, queryClient])

  return null
}
