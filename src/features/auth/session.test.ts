import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { fakeTokens } from '@/test/jwt'

type SessionModule = typeof import('./session')
let session: SessionModule

function installFakeLocks(beforeEach?: () => void) {
  let chain = Promise.resolve<unknown>(undefined)
  const locks = {
    request: (_name: string, callback: () => Promise<unknown>) => {
      const run = chain.then(() => {
        beforeEach?.()
        return callback()
      })
      chain = run.catch(() => undefined)
      return run
    },
  }
  Object.defineProperty(navigator, 'locks', { value: locks, configurable: true })
}

function refreshHandler(respond: (refreshToken: string) => Response) {
  const sent: string[] = []
  server.use(
    http.post(`${API_URL}/auth/refresh`, async ({ request }) => {
      const body = (await request.json()) as { refreshToken: string }
      sent.push(body.refreshToken)
      return respond(body.refreshToken)
    }),
  )
  return sent
}

beforeEach(async () => {
  vi.resetModules()
  installFakeLocks()
  session = await import('./session')
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'locks')
})

describe('signIn', () => {
  it('guarda o refresh no localStorage e o access só em memória', () => {
    const tokens = fakeTokens({ sub: 'u-1' }, 'refresh-1')
    session.signIn(tokens)
    expect(localStorage.getItem('orderflow.refresh')).toBe('refresh-1')
    expect(session.getAccessToken()).toBe(tokens.token)
    expect(JSON.stringify(localStorage)).not.toContain(tokens.token)
  })

  it('conta a validade a partir da chegada, mesmo com o relógio adiantado', () => {
    session.signIn({ ...fakeTokens({ sub: 'u-1', expInSeconds: -3600 }), expiresIn: 900 })
    const remaining = session.accessExpiresAt()! - Date.now()
    expect(remaining).toBeGreaterThan(890_000)
    expect(remaining).toBeLessThanOrEqual(900_000)
  })

  it('tira id e papel do token', () => {
    session.signIn(fakeTokens({ sub: 'u-1', role: 'ADMIN' }))
    expect(session.getSession()).toEqual({ userId: 'u-1', role: 'ADMIN' })
  })
})

describe('initSession', () => {
  it('renova com o refresh guardado e troca os dois tokens', async () => {
    localStorage.setItem('orderflow.refresh', 'refresh-guardado')
    const sent = refreshHandler(() =>
      HttpResponse.json(fakeTokens({ sub: 'u-2' }, 'refresh-trocado')),
    )
    await session.initSession()
    expect(sent).toEqual(['refresh-guardado'])
    expect(localStorage.getItem('orderflow.refresh')).toBe('refresh-trocado')
    expect(session.getSession()).toEqual({ userId: 'u-2', role: 'USER' })
  })
})

describe('refreshSession', () => {
  beforeEach(() => {
    localStorage.setItem('orderflow.refresh', 'refresh-atual')
  })

  it('com 401, apaga o refresh e devolve expired', async () => {
    refreshHandler(() =>
      HttpResponse.json({ status: 401, message: '', errors: {} }, { status: 401 }),
    )
    await expect(session.refreshSession()).resolves.toBe('expired')
    expect(localStorage.getItem('orderflow.refresh')).toBeNull()
    expect(session.getSession()).toBeNull()
  })

  it('com 503, devolve unavailable e mantém o refresh sem marca de incerteza', async () => {
    refreshHandler(() =>
      HttpResponse.json({ status: 503, message: '', errors: {} }, { status: 503 }),
    )
    await expect(session.refreshSession()).resolves.toBe('unavailable')
    expect(localStorage.getItem('orderflow.refresh')).toBe('refresh-atual')
    expect(localStorage.getItem('orderflow.refresh-uncertain-at')).toBeNull()
  })

  it.each([
    ['504', () => HttpResponse.json({ status: 504, message: '', errors: {} }, { status: 504 })],
    ['erro de rede', () => HttpResponse.error()],
    ['500', () => HttpResponse.json({ status: 500, message: '', errors: {} }, { status: 500 })],
    ['502', () => HttpResponse.json({ status: 502, message: '', errors: {} }, { status: 502 })],
  ])('com %s, devolve uncertain e grava a marca', async (_label, respond) => {
    refreshHandler(respond)
    await expect(session.refreshSession()).resolves.toBe('uncertain')
    expect(localStorage.getItem('orderflow.refresh-uncertain-at')).not.toBeNull()
  })

  it('espera 5 s depois de uma renovação incerta e então tenta uma vez com o mesmo token', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    let answer: () => Response = () => HttpResponse.error()
    const sent = refreshHandler(() => answer())
    await expect(session.refreshSession()).resolves.toBe('uncertain')

    now.mockReturnValue(1_004_999)
    await expect(session.refreshSession()).resolves.toBe('uncertain')
    expect(sent).toHaveLength(1)

    now.mockReturnValue(1_005_000)
    answer = () => HttpResponse.json(fakeTokens({ sub: 'u-3' }))
    await expect(session.refreshSession()).resolves.toBe('refreshed')
    expect(sent).toEqual(['refresh-atual', 'refresh-atual'])
    expect(localStorage.getItem('orderflow.refresh-uncertain-at')).toBeNull()
  })

  it('faz uma requisição só para duas chamadas simultâneas na mesma aba', async () => {
    const sent = refreshHandler(() => HttpResponse.json(fakeTokens({ sub: 'u-4' })))
    const [first, second] = await Promise.all([session.refreshSession(), session.refreshSession()])
    expect([first, second]).toEqual(['refreshed', 'refreshed'])
    expect(sent).toHaveLength(1)
  })

  it('usa o refresh que outra aba gravou antes de esta pegar a trava', async () => {
    installFakeLocks(() => localStorage.setItem('orderflow.refresh', 'refresh-da-outra-aba'))
    const sent = refreshHandler(() => HttpResponse.json(fakeTokens({ sub: 'u-5' })))
    await session.refreshSession()
    expect(sent).toEqual(['refresh-da-outra-aba'])
  })
})

describe('outras abas', () => {
  it('a aba de visitante entra quando outra aba entra', async () => {
    refreshHandler(() => HttpResponse.json(fakeTokens({ sub: 'u-9' }, 'refresh-9')))
    localStorage.setItem('orderflow.refresh', 'refresh-de-outra-aba')
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'orderflow.refresh', newValue: 'refresh-de-outra-aba' }),
    )
    await vi.waitFor(() => expect(session.getSession()).toEqual({ userId: 'u-9', role: 'USER' }))
  })

  it('zera a sessão quando outra aba apaga o refresh', () => {
    session.signIn(fakeTokens({ sub: 'u-6' }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'orderflow.refresh', newValue: null }))
    expect(session.getSession()).toBeNull()
    expect(session.getAccessToken()).toBeNull()
  })
})

describe('signOut', () => {
  it('espera a renovação de outra aba e não deixa o refresh novo para trás', async () => {
    session.signIn(fakeTokens({ sub: 'u-10' }, 'refresh-antes'))
    let arrived = () => undefined as void
    const reached = new Promise<void>((resolve) => {
      arrived = resolve
    })
    server.use(
      http.post(`${API_URL}/auth/refresh`, async () => {
        arrived()
        await new Promise((resolve) => setTimeout(resolve, 50))
        return HttpResponse.json(fakeTokens({ sub: 'u-10' }, 'refresh-girado'))
      }),
      http.post(`${API_URL}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
    )
    const refreshing = session.refreshSession()
    await reached
    await session.signOut()
    await refreshing
    expect(localStorage.getItem('orderflow.refresh')).toBeNull()
    expect(session.getSession()).toBeNull()
  })

  it('avisa o servidor sem Authorization e limpa tudo', async () => {
    session.signIn(fakeTokens({ sub: 'u-7' }, 'refresh-sair'))
    const seen: { auth: string | null; body: unknown }[] = []
    server.use(
      http.post(`${API_URL}/auth/logout`, async ({ request }) => {
        seen.push({ auth: request.headers.get('Authorization'), body: await request.json() })
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await session.signOut()
    expect(seen).toEqual([{ auth: null, body: { refreshToken: 'refresh-sair' } }])
    expect(localStorage.getItem('orderflow.refresh')).toBeNull()
    expect(session.getSession()).toBeNull()
  })

  it('limpa tudo mesmo se a chamada falhar', async () => {
    session.signIn(fakeTokens({ sub: 'u-8' }))
    server.use(http.post(`${API_URL}/auth/logout`, () => HttpResponse.error()))
    await session.signOut()
    expect(localStorage.getItem('orderflow.refresh')).toBeNull()
    expect(session.getAccessToken()).toBeNull()
  })
})
