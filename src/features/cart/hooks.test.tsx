import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createQueryClient } from '@/app/queryClient'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { errorBody, mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { useCartCount, useSetQuantity } from './hooks'
import { rememberAddIntent, takeAddIntent } from './addIntent'

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
}

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens())
})

describe('useCartCount', () => {
  it('soma as quantidades dos itens', async () => {
    server.use(
      http.get(`${API_URL}/cart`, () =>
        HttpResponse.json({
          id: 'c',
          total: 1049.7,
          items: [
            { productId: 'a', productName: 'A', quantity: 1, price: 489.9, totalPrice: 489.9 },
            { productId: 'b', productName: 'B', quantity: 2, price: 279.9, totalPrice: 559.8 },
          ],
        }),
      ),
    )
    const { result } = renderHook(() => useCartCount(), { wrapper })
    await waitFor(() => expect(result.current).toBe(3))
  })
})

describe('mutação que falha', () => {
  it('depois de 401 e refresh, não repete o PUT e relê o carrinho', async () => {
    let puts = 0
    let gets = 0
    server.use(
      http.put(`${API_URL}/cart/items/:id`, () => {
        puts += 1
        return errorBody(401)
      }),
      http.get(`${API_URL}/cart`, () => {
        gets += 1
        return HttpResponse.json({ id: 'c', items: [], total: 0 })
      }),
    )
    const { result } = renderHook(() => ({ set: useSetQuantity(), count: useCartCount() }), {
      wrapper,
    })
    await waitFor(() => expect(gets).toBe(1))
    act(() => result.current.set.mutate({ productId: 'p-1', quantity: 2 }))
    await waitFor(() => expect(result.current.set.isError).toBe(true))
    await waitFor(() => expect(gets).toBe(2))
    expect(puts).toBe(1)
  })
})

describe('intenção de compra', () => {
  it('guarda no sessionStorage e é lida uma vez', () => {
    rememberAddIntent({ productId: 'p-1', quantity: 2, productName: 'Mouse sem fio' })
    expect(sessionStorage.getItem('orderflow.add-intent')).not.toBeNull()
    expect(takeAddIntent()).toEqual({ productId: 'p-1', quantity: 2, productName: 'Mouse sem fio' })
    expect(takeAddIntent()).toBeNull()
  })
})
