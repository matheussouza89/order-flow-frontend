import { QueryClient } from '@tanstack/react-query'
import { onReconnect } from '@/shared/api/connection'
import { isTransient, toApiFailure } from '@/shared/api/failure'

const MAX_READ_RETRIES = 1

export function shouldRetryRead(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_READ_RETRIES && isTransient(toApiFailure(error))
}

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetryRead,
        retryDelay: 1000,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
  onReconnect(() => {
    void client.invalidateQueries()
  })
  return client
}
