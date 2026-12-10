import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { act, renderHook, screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createQueryClient } from '@/app/queryClient'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { orderKey } from '@/features/orders'
import { products } from '@/mocks/data/products'
import { createOrder, updateOrderStatus } from '@/mocks/db'
import { errorBody, mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { FORBIDDEN_TEXT } from '@/shared/api/failure'
import type { OrderResponse } from '@/shared/api/types'
import { Toaster } from '@/shared/ui/Toaster'
import { useAdminOrderAction } from './useAdminOrderAction'

let order: OrderResponse
let client: QueryClient

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens('admin', 'ADMIN'))
  client = createQueryClient()
  order = createOrder([{ productId: products[0]!.id, quantity: 1 }], 'CONFIRMED')
})

function countShips(status?: number, after?: () => void) {
  let calls = 0
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/ship')) calls += 1
  })
  if (status) {
    server.use(
      http.post(`${API_URL}/orders/:id/ship`, () => {
        after?.()
        return errorBody(status)
      }),
    )
  }
  return () => calls
}

async function ship() {
  const hook = renderHook(() => useAdminOrderAction(order, 'ship'), { wrapper })
  act(() => hook.result.current.run())
  return hook
}

describe('useAdminOrderAction', () => {
  it('envia, grava o pedido novo e confirma', async () => {
    const calls = countShips()
    const { result } = await ship()
    expect(await screen.findByText('Pedido enviado')).toBeInTheDocument()
    expect(client.getQueryData<OrderResponse>(orderKey(order.id))?.status).toBe('SHIPPED')
    expect(result.current.notice).toBeNull()
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })

  it('dois cliques seguidos fazem um envio só', async () => {
    const calls = countShips()
    const { result } = renderHook(() => useAdminOrderAction(order, 'ship'), { wrapper })
    act(() => {
      result.current.run()
      result.current.run()
    })
    await screen.findByText('Pedido enviado')
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })

  it('um clique logo depois do sucesso não envia de novo', async () => {
    const calls = countShips()
    const { result } = renderHook(() => useAdminOrderAction(order, 'ship'), { wrapper })
    act(() => result.current.run())
    await waitFor(() => expect(result.current.pending).toBe(false))
    expect(result.current.settling).toBe(true)
    act(() => result.current.run())
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(calls()).toBe(1)
    await waitFor(() => expect(result.current.settling).toBe(false), { timeout: 2000 })
    server.events.removeAllListeners()
  })

  it('com 409 e o pedido já enviado, diz que já tinha sido enviado', async () => {
    const calls = countShips(409, () => updateOrderStatus(order.id, 'SHIPPED'))
    const { result } = await ship()
    await waitFor(() => expect(result.current.notice).toBe('Este pedido já tinha sido enviado.'))
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })

  it('com 504 e nada mudou, diz que a ação não chegou', async () => {
    const calls = countShips(504)
    const { result } = await ship()
    await waitFor(() =>
      expect(result.current.notice).toBe(
        'A ação não chegou. O pedido continua confirmado. Tente de novo.',
      ),
    )
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })

  it('com 504 e sem conseguir reler, pede para recarregar', async () => {
    const calls = countShips(504)
    server.use(http.get(`${API_URL}/orders/:id`, () => errorBody(503)))
    const { result } = await ship()
    await waitFor(() =>
      expect(result.current.notice).toBe(
        'Não deu para conferir o pedido agora. Recarregue a página.',
      ),
    )
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })

  it('com 403, diz que a conta não tem acesso', async () => {
    const calls = countShips(403)
    const { result } = await ship()
    await waitFor(() => expect(result.current.notice).toBe(FORBIDDEN_TEXT))
    expect(calls()).toBe(1)
    server.events.removeAllListeners()
  })
})
