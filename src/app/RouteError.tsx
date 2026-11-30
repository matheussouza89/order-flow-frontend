import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { onReconnect } from '@/shared/api/connection'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'

export function RouteError({ title, text }: { title: string; text: string }) {
  const router = useRouter()
  useEffect(() => onReconnect(() => void router.invalidate()), [router])
  return <ErrorBlock prominent title={title} text={text} onRetry={() => void router.invalidate()} />
}
