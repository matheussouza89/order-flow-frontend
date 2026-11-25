import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL, api } from './client'
import { getConnectionStatus, onReconnect } from './connection'

async function goOnline() {
  server.use(http.get(`${API_URL}/products`, () => HttpResponse.json({ content: [] })))
  await api.get('/products')
}

beforeEach(async () => {
  await goOnline()
  server.resetHandlers()
})

afterEach(async () => {
  vi.useRealTimers()
  await goOnline()
})

describe('status da conexão', () => {
  it('fica offline numa falha de rede', async () => {
    server.use(http.get(`${API_URL}/cart`, () => HttpResponse.error()))
    await expect(api.get('/cart')).rejects.toBeDefined()
    expect(getConnectionStatus()).toBe('offline')
  })

  it('continua online com um 503, porque o servidor respondeu', async () => {
    server.use(
      http.get(`${API_URL}/cart`, () =>
        HttpResponse.json({ status: 503, message: '', errors: {} }, { status: 503 }),
      ),
    )
    await expect(api.get('/cart')).rejects.toBeDefined()
    expect(getConnectionStatus()).toBe('online')
  })

  it('confere o servidor a cada 10 s e avisa quando ele volta', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    let probes = 0
    let serverUp = false
    server.use(
      http.get(`${API_URL}/cart`, () => HttpResponse.error()),
      http.get(`${API_URL}/products`, ({ request }) => {
        const url = new URL(request.url)
        if (url.searchParams.get('size') === '1') probes += 1
        return serverUp ? HttpResponse.json({ content: [] }) : HttpResponse.error()
      }),
    )
    const reconnected = vi.fn()
    const unsubscribe = onReconnect(reconnected)
    await expect(api.get('/cart')).rejects.toBeDefined()
    expect(getConnectionStatus()).toBe('offline')

    await vi.advanceTimersByTimeAsync(10_000)
    await vi.waitFor(() => expect(probes).toBe(1))
    expect(getConnectionStatus()).toBe('offline')

    serverUp = true
    await vi.advanceTimersByTimeAsync(10_000)
    await vi.waitFor(() => expect(getConnectionStatus()).toBe('online'))
    expect(probes).toBe(2)
    expect(reconnected).toHaveBeenCalledTimes(1)
    unsubscribe()
  })
})
