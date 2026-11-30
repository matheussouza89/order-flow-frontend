import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { isTransient, toApiFailure } from '@/shared/api/failure'
import type { OrderStatus } from '@/shared/api/types'
import { cancelOrder, confirmOrder, orderKey, orderQuery } from '../api'

export type TransitionAction = 'confirm' | 'cancel'

export type TransitionOutcome =
  'done' | 'still-pending' | 'already-confirmed' | 'already-cancelled' | 'failed'

function outcomeFor(status: OrderStatus): TransitionOutcome {
  if (status === 'PENDING') return 'still-pending'
  if (status === 'CANCELLED') return 'already-cancelled'
  return 'already-confirmed'
}

export function useOrderTransition(id: string, action: TransitionAction) {
  const queryClient = useQueryClient()
  const [outcome, setOutcome] = useState<TransitionOutcome | null>(null)

  async function reread(): Promise<TransitionOutcome> {
    try {
      const order = await queryClient.fetchQuery({ ...orderQuery(id), staleTime: 0, retry: false })
      return outcomeFor(order.status)
    } catch {
      return 'failed'
    }
  }

  const mutation = useMutation({
    mutationFn: () => (action === 'confirm' ? confirmOrder(id) : cancelOrder(id)),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKey(id), order)
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      setOutcome('done')
    },
    onError: async (error) => {
      const failure = toApiFailure(error)
      const conflict = failure.kind === 'http' && failure.status === 409
      setOutcome(isTransient(failure) || conflict ? await reread() : 'failed')
    },
  })

  return {
    run: () => {
      setOutcome(null)
      mutation.mutate()
    },
    pending: mutation.isPending,
    outcome,
  }
}
