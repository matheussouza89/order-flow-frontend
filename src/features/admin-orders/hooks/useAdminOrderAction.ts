import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { cancelOrder, orderKey, orderQuery } from '@/features/orders'
import { FORBIDDEN_TEXT, isTransient, toApiFailure } from '@/shared/api/failure'
import type { OrderResponse, OrderStatus, PageResponse } from '@/shared/api/types'
import { showSuccess } from '@/shared/ui/Toaster'
import { deliverOrder, shipOrder } from '../api'
import { transitionNotice, type AdminAction } from '../rules'

const REQUESTS: Record<AdminAction, (id: string) => Promise<OrderResponse>> = {
  ship: shipOrder,
  deliver: deliverOrder,
  cancel: cancelOrder,
}

const DONE: Record<AdminAction, string> = {
  ship: 'Pedido enviado',
  deliver: 'Pedido entregue',
  cancel: 'Pedido cancelado',
}

const REREAD_FAILED = 'Não deu para conferir o pedido agora. Recarregue a página.'
const ACTION_FAILED = 'Não deu para concluir a ação. Tente de novo.'
const SETTLE_MS = 1000

export function useAdminOrderAction(order: OrderResponse, action: AdminAction) {
  const queryClient = useQueryClient()
  const running = useRef(false)
  const lockedUntil = useRef(0)
  const [pending, setPending] = useState(false)
  const [settling, setSettling] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  function refreshLists() {
    void queryClient.invalidateQueries({ queryKey: ['orders'] })
  }

  async function reread(id: string, current: AdminAction, before: OrderStatus) {
    try {
      const latest = await queryClient.fetchQuery({ ...orderQuery(id), staleTime: 0, retry: false })
      return transitionNotice(current, before, latest.status)
    } catch {
      return REREAD_FAILED
    } finally {
      refreshLists()
    }
  }

  async function execute(id: string, current: AdminAction, before: OrderStatus) {
    try {
      const updated = await REQUESTS[current](id)
      lockedUntil.current = Date.now() + SETTLE_MS
      setSettling(true)
      setTimeout(() => setSettling(false), SETTLE_MS)
      queryClient.setQueryData(orderKey(id), updated)
      queryClient.setQueriesData<PageResponse<OrderResponse>>(
        { queryKey: ['orders', 'admin'] },
        (page) =>
          page && {
            ...page,
            content: page.content.map((item) => (item.id === id ? updated : item)),
          },
      )
      refreshLists()
      showSuccess(DONE[current])
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && failure.status === 403) {
        setNotice(FORBIDDEN_TEXT)
      } else if (isTransient(failure) || (failure.kind === 'http' && failure.status === 409)) {
        setNotice(await reread(id, current, before))
      } else {
        setNotice(ACTION_FAILED)
      }
    }
  }

  return {
    run: (onSettled?: () => void) => {
      if (running.current || Date.now() < lockedUntil.current) return
      running.current = true
      setPending(true)
      setNotice(null)
      void execute(order.id, action, order.status).finally(() => {
        running.current = false
        setPending(false)
        onSettled?.()
      })
    },
    pending,
    settling,
    notice,
  }
}
