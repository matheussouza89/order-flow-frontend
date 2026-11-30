import { QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL, api } from '@/shared/api/client'
import * as connection from '@/shared/api/connection'
import { createQueryClient } from './queryClient'

vi.mock('@/shared/api/connection', () => ({ onReconnect: vi.fn(() => () => undefined) }))

function wrapperFor(client = createQueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function answerWith(statuses: number[]) {
  let calls = 0
  server.use(
    http.get(`${API_URL}/dados`, () => {
      const status = statuses[Math.min(calls, statuses.length - 1)] ?? 200
      calls += 1
      return status === 200
        ? HttpResponse.json({ ok: true })
        : HttpResponse.json({ status, message: '', errors: {} }, { status })
    }),
  )
  return () => calls
}

describe('createQueryClient', () => {
  it('repete uma vez, 1 s depois, uma leitura que deu 503', async () => {
    const calls = answerWith([503, 200])
    const startedAt = Date.now()
    const { result } = renderHook(
      () => useQuery({ queryKey: ['dados'], queryFn: () => api.get('/dados').then((r) => r.data) }),
      { wrapper: wrapperFor() },
    )
    await waitFor(() => expect(result.current.data).toEqual({ ok: true }), { timeout: 3000 })
    expect(calls()).toBe(2)
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(1000)
  })

  it('não repete uma leitura que deu 400', async () => {
    const calls = answerWith([400])
    const { result } = renderHook(
      () => useQuery({ queryKey: ['dados'], queryFn: () => api.get('/dados').then((r) => r.data) }),
      { wrapper: wrapperFor() },
    )
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(calls()).toBe(1)
  })

  it('não repete uma mutação que deu 503', async () => {
    let calls = 0
    server.use(
      http.post(`${API_URL}/acao`, () => {
        calls += 1
        return HttpResponse.json({ status: 503, message: '', errors: {} }, { status: 503 })
      }),
    )
    const { result } = renderHook(() => useMutation({ mutationFn: () => api.post('/acao') }), {
      wrapper: wrapperFor(),
    })
    result.current.mutate()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(calls).toBe(1)
  })

  it('não relê ao voltar o foco por padrão', () => {
    expect(createQueryClient().getDefaultOptions().queries?.refetchOnWindowFocus).toBe(false)
  })

  it('relê tudo quando a conexão volta', () => {
    const client = createQueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const listener = vi.mocked(connection.onReconnect).mock.calls.at(-1)?.[0]
    listener?.()
    expect(invalidate).toHaveBeenCalledTimes(1)
  })
})
