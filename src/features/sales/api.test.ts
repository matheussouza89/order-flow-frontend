import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { fetchDailySales, fetchTopProducts, rebuildSales, rebuildText } from './api'

function captureRequests() {
  const calls: string[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    calls.push(`${request.method} ${url.pathname}${decodeURIComponent(url.search)}`)
  })
  return calls
}

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens('admin', 'ADMIN'))
})

afterEach(() => {
  server.events.removeAllListeners()
})

describe('API de vendas', () => {
  it('lê o diário do período', async () => {
    const calls = captureRequests()
    await fetchDailySales('2026-11-01', '2026-11-30')
    expect(calls).toEqual(['GET /admin/sales/daily?from=2026-11-01&to=2026-11-30'])
  })

  it('lê os mais vendidos com limite', async () => {
    const calls = captureRequests()
    await fetchTopProducts(10)
    expect(calls).toEqual(['GET /admin/sales/top-products?limit=10'])
  })

  it('refaz o relatório', async () => {
    const calls = captureRequests()
    await rebuildSales()
    expect(calls).toEqual(['POST /admin/sales/rebuild'])
  })
})

describe('rebuildText', () => {
  it.each([
    [0, 'Relatório refeito. Nenhum pedido precisou ser regravado.'],
    [1, 'Relatório refeito: 1 pedido regravado.'],
    [12, 'Relatório refeito: 12 pedidos regravados.'],
  ])('%i regravados', (rebuilt, text) => {
    expect(rebuildText({ rebuilt })).toBe(text)
  })
})
