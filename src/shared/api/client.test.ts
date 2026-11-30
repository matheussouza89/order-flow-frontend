import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL, api, installAuthHooks, isPublicRequest } from './client'

afterEach(() => {
  installAuthHooks(null)
})

describe('isPublicRequest', () => {
  it.each([
    ['post', '/auth/login', true],
    ['post', '/auth/refresh', true],
    ['get', '/products?page=0', true],
    ['get', '/products/3f9a2c1e-7b0d-4c1a-9e2f-51d0a8c4b7e3', true],
    ['post', '/products', false],
    ['get', '/cart', false],
    ['get', `${API_URL}/orders`, false],
  ])('%s %s → %s', (method, url, expected) => {
    expect(isPublicRequest(method, url)).toBe(expected)
  })
})

function installHooks(token: { value: string }, outcome: 'retry' | 'fail' = 'retry') {
  const hooks = {
    getAccessToken: () => token.value,
    ensureFreshAccess: vi.fn(async () => undefined),
    handleUnauthorized: vi.fn(async () => {
      token.value = 'novo'
      return outcome
    }),
  }
  installAuthHooks(hooks)
  return hooks
}

describe('cabeçalho Authorization', () => {
  it('não vai nas rotas públicas e vai nas protegidas', async () => {
    const seen: Record<string, string | null> = {}
    server.use(
      http.get(`${API_URL}/products`, ({ request }) => {
        seen.products = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
      http.get(`${API_URL}/cart`, ({ request }) => {
        seen.cart = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )
    const hooks = installHooks({ value: 'abc' })
    await api.get('/products')
    await api.get('/cart')
    expect(seen.products).toBeNull()
    expect(seen.cart).toBe('Bearer abc')
    expect(hooks.ensureFreshAccess).toHaveBeenCalledTimes(1)
  })
})

describe('resposta 401', () => {
  it('renova e repete uma vez com o token novo', async () => {
    const tokens: (string | null)[] = []
    server.use(
      http.get(`${API_URL}/cart`, ({ request }) => {
        const header = request.headers.get('Authorization')
        tokens.push(header)
        return header === 'Bearer novo'
          ? HttpResponse.json({ ok: true })
          : HttpResponse.json({ status: 401, message: '', errors: {} }, { status: 401 })
      }),
    )
    installHooks({ value: 'velho' })
    const response = await api.get('/cart')
    expect(response.data).toEqual({ ok: true })
    expect(tokens).toEqual(['Bearer velho', 'Bearer novo'])
  })

  it('desiste depois do segundo 401, sem terceira chamada', async () => {
    let calls = 0
    server.use(
      http.get(`${API_URL}/cart`, () => {
        calls += 1
        return HttpResponse.json({ status: 401, message: '', errors: {} }, { status: 401 })
      }),
    )
    installHooks({ value: 'velho' })
    await expect(api.get('/cart')).rejects.toMatchObject({ response: { status: 401 } })
    expect(calls).toBe(2)
  })

  it('não tenta renovar quando o 401 vem de /auth', async () => {
    server.use(
      http.post(`${API_URL}/auth/login`, () =>
        HttpResponse.json(
          { status: 401, message: 'Invalid credentials', errors: {} },
          { status: 401 },
        ),
      ),
    )
    const hooks = installHooks({ value: 'velho' })
    await expect(api.post('/auth/login', {})).rejects.toMatchObject({ response: { status: 401 } })
    expect(hooks.handleUnauthorized).not.toHaveBeenCalled()
  })

  it('com noRetryAfterRefresh, renova mas não repete', async () => {
    let calls = 0
    server.use(
      http.put(`${API_URL}/cart/items/abc`, () => {
        calls += 1
        return HttpResponse.json({ status: 401, message: '', errors: {} }, { status: 401 })
      }),
    )
    const hooks = installHooks({ value: 'velho' })
    await expect(
      api.put('/cart/items/abc', { quantity: 2 }, { noRetryAfterRefresh: true }),
    ).rejects.toMatchObject({ response: { status: 401 } })
    expect(hooks.handleUnauthorized).toHaveBeenCalledTimes(1)
    expect(calls).toBe(1)
  })
})
