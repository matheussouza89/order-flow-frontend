import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createQueryClient } from '@/app/queryClient'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { products } from '@/mocks/data/products'
import { createOrder, db, updateOrderStatus } from '@/mocks/db'
import { errorBody, mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import type { OrderResponse } from '@/shared/api/types'
import { useOrderTransition } from './useOrderTransition'

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
}

let order: OrderResponse

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens())
  order = createOrder([{ productId: products[0]!.id, quantity: 1 }])
})

function failTransition(status: number, after?: () => void) {
  let calls = 0
  server.use(
    http.post(`${API_URL}/orders/:id/:action`, () => {
      calls += 1
      after?.()
      return errorBody(status)
    }),
  )
  return () => calls
}

async function run(action: 'confirm' | 'cancel') {
  const { result } = renderHook(() => useOrderTransition(order.id, action), { wrapper })
  act(() => result.current.run())
  await waitFor(() => expect(result.current.outcome).not.toBeNull())
  return result.current.outcome
}

describe('useOrderTransition', () => {
  it('confirma com sucesso', async () => {
    await expect(run('confirm')).resolves.toBe('done')
    expect(db.orders[0]?.status).toBe('CONFIRMED')
  })

  it('com 504 e o pedido ainda pendente, avisa que continua pendente', async () => {
    const calls = failTransition(504)
    await expect(run('confirm')).resolves.toBe('still-pending')
    expect(calls()).toBe(1)
  })

  it('com 504 e o pedido confirmado, avisa que já foi confirmado', async () => {
    const calls = failTransition(504, () => updateOrderStatus(order.id, 'CONFIRMED'))
    await expect(run('confirm')).resolves.toBe('already-confirmed')
    expect(calls()).toBe(1)
  })

  it('com 409, relê e reflete o status lido', async () => {
    failTransition(409, () => updateOrderStatus(order.id, 'CONFIRMED'))
    await expect(run('confirm')).resolves.toBe('already-confirmed')
  })

  it('cancelar com 504 e o pedido cancelado dá already-cancelled', async () => {
    failTransition(504, () => updateOrderStatus(order.id, 'CANCELLED'))
    await expect(run('cancel')).resolves.toBe('already-cancelled')
  })

  it('sem conseguir reler, dá failed', async () => {
    server.use(
      http.post(`${API_URL}/orders/:id/:action`, () => errorBody(504)),
      http.get(`${API_URL}/orders/:id`, () => errorBody(503)),
    )
    await expect(run('confirm')).resolves.toBe('failed')
  })
})
