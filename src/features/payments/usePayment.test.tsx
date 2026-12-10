import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '@/app/queryClient'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { errorBody, mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import type { OrderResponse, OrderStatus, PaymentStatus } from '@/shared/api/types'
import { usePayment } from './usePayment'

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
}

function order(status: OrderStatus): OrderResponse {
  return { id: 'o-1', status, total: 10, items: [], createdAt: '', updatedAt: '' }
}

function payment(status: PaymentStatus) {
  return {
    id: 'p-1',
    orderId: 'o-1',
    amount: 10,
    status,
    gatewayReference: status === 'APPROVED' ? 'ch_123' : null,
    reason: null,
    createdAt: '2026-11-18T17:32:00Z',
    updatedAt: '2026-11-18T17:32:00Z',
  }
}

function answer(sequence: (() => Response)[]) {
  let calls = 0
  server.use(
    http.get(`${API_URL}/payments/orders/:id`, () => {
      const respond = sequence[Math.min(calls, sequence.length - 1)]!
      calls += 1
      return respond()
    }),
  )
  return () => calls
}

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('usePayment', () => {
  it('não consulta o pagamento de pedido pendente', async () => {
    const calls = answer([() => HttpResponse.json(payment('APPROVED'))])
    renderHook(() => usePayment(order('PENDING')), { wrapper })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(calls()).toBe(0)
  })

  it('passa de processando a aprovado e para de consultar', async () => {
    const calls = answer([() => errorBody(404), () => HttpResponse.json(payment('APPROVED'))])
    const { result } = renderHook(() => usePayment(order('CONFIRMED')), { wrapper })
    expect(result.current.view).toBe('processing')
    await waitFor(() => expect(result.current.view).toBe('approved'), { timeout: 3000 })
    const settledAt = calls()
    await new Promise((resolve) => setTimeout(resolve, 1200))
    expect(calls()).toBe(settledAt)
  })

  it('depois de 60 s sem resposta, para e oferece verificar de novo', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], shouldAdvanceTime: true })
    const calls = answer([() => HttpResponse.json(payment('PENDING'))])
    const { result } = renderHook(() => usePayment(order('CONFIRMED')), { wrapper })
    await waitFor(() => expect(calls()).toBeGreaterThan(0))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000)
    })
    expect(result.current.view).toBe('no-answer')
    const stoppedAt = calls()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(calls()).toBe(stoppedAt)
    act(() => result.current.checkAgain())
    expect(result.current.view).toBe('processing')
    await waitFor(() => expect(calls()).toBeGreaterThan(stoppedAt))
  })

  it('fica indisponível depois de dois 503', async () => {
    answer([() => errorBody(503, 'Service unavailable')])
    const { result } = renderHook(() => usePayment(order('CONFIRMED')), { wrapper })
    await waitFor(() => expect(result.current.view).toBe('unavailable'), { timeout: 3000 })
  })

  it('fica indisponível quando o serviço cai depois de um 404', async () => {
    answer([() => errorBody(404), () => errorBody(503, 'Service unavailable')])
    const { result } = renderHook(() => usePayment(order('CONFIRMED')), { wrapper })
    await waitFor(() => expect(result.current.view).toBe('unavailable'), { timeout: 6000 })
  }, 10_000)

  it('trata a ausência de pagamento de pedido cancelado como sem pagamento', async () => {
    const calls = answer([() => errorBody(404)])
    const { result } = renderHook(() => usePayment(order('CANCELLED')), { wrapper })
    await waitFor(() => expect(result.current.view).toBe('no-payment'))
    await new Promise((resolve) => setTimeout(resolve, 1200))
    expect(calls()).toBe(1)
  })
})
