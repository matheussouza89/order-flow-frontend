import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('API da demonstração', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('os handlers respondem no mesmo endereço que o cliente chama', async () => {
    vi.stubEnv('VITE_API_URL', '/api')
    vi.resetModules()
    const { API_URL } = await import('@/shared/api/client')
    const { API } = await import('./handlers')
    expect(API_URL).toBe('/api')
    expect(API).toBe(API_URL)
  })

  it('no modo mocks, a API fica na mesma origem da página', () => {
    const env = readFileSync('.env.mocks', 'utf8')
    expect(env).toMatch(/^VITE_API_URL=\/api$/m)
  })
})
