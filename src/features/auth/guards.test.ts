import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as session from './session'
import { homeFor, requireCustomer, sanitizeReturnTo } from './guards'

vi.mock('./session', () => ({ getSession: vi.fn() }))

const mocked = vi.mocked(session)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('sanitizeReturnTo', () => {
  it('aceita caminho interno', () => {
    expect(sanitizeReturnTo('/carrinho')).toBe('/carrinho')
    expect(sanitizeReturnTo('/pedidos/abc?x=1')).toBe('/pedidos/abc?x=1')
  })

  it.each([
    '//evil.example',
    'https://evil.example',
    '/\\evil.example',
    '/entrar',
    '/criar-conta?x=1',
    undefined,
    42,
  ])('troca %s pelo catálogo', (value) => {
    expect(sanitizeReturnTo(value)).toBe('/')
  })
})

describe('homeFor', () => {
  it('leva o admin ao catálogo até existir o backoffice', () => {
    expect(homeFor({ userId: 'a', role: 'ADMIN' }, '/carrinho')).toBe('/')
  })

  it('leva o cliente de volta para onde estava', () => {
    expect(homeFor({ userId: 'c', role: 'USER' }, '/carrinho')).toBe('/carrinho')
  })
})

function redirectHref(run: () => void): string | undefined {
  try {
    run()
  } catch (error) {
    return (error as { options?: { href?: string } }).options?.href
  }
  return undefined
}

describe('requireCustomer', () => {
  it('manda quem não entrou para Entrar, guardando a volta', () => {
    mocked.getSession.mockReturnValue(null)
    expect(redirectHref(() => requireCustomer('/carrinho'))).toBe('/entrar?volta=%2Fcarrinho')
  })

  it('manda o admin para o catálogo', () => {
    mocked.getSession.mockReturnValue({ userId: 'a', role: 'ADMIN' })
    expect(redirectHref(() => requireCustomer('/carrinho'))).toBe('/')
  })

  it('deixa o cliente passar', () => {
    mocked.getSession.mockReturnValue({ userId: 'c', role: 'USER' })
    expect(() => requireCustomer('/carrinho')).not.toThrow()
  })
})
