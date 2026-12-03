import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as session from './session'
import { homeFor, requireAdmin, requireCustomer, sanitizeReturnTo } from './guards'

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
  it('leva o admin ao backoffice', () => {
    expect(homeFor({ userId: 'a', role: 'ADMIN' }, '/carrinho')).toBe('/admin')
    expect(homeFor({ userId: 'a', role: 'ADMIN' })).toBe('/admin')
  })

  it('devolve o admin ao endereço do backoffice de onde veio', () => {
    expect(homeFor({ userId: 'a', role: 'ADMIN' }, '/admin/vendas')).toBe('/admin/vendas')
    expect(homeFor({ userId: 'a', role: 'ADMIN' }, '/administrar')).toBe('/admin')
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

  it('manda o admin para o backoffice', () => {
    mocked.getSession.mockReturnValue({ userId: 'a', role: 'ADMIN' })
    expect(redirectHref(() => requireCustomer('/carrinho'))).toBe('/admin')
  })

  it('deixa o cliente passar', () => {
    mocked.getSession.mockReturnValue({ userId: 'c', role: 'USER' })
    expect(() => requireCustomer('/carrinho')).not.toThrow()
  })
})

describe('requireAdmin', () => {
  it('manda o visitante para Entrar com o aviso, guardando a volta', () => {
    mocked.getSession.mockReturnValue(null)
    expect(redirectHref(() => requireAdmin('/admin/vendas'))).toBe(
      '/entrar?motivo=admin&volta=%2Fadmin%2Fvendas',
    )
  })

  it('manda o cliente para a tela de sem acesso', () => {
    mocked.getSession.mockReturnValue({ userId: 'c', role: 'USER' })
    expect(redirectHref(() => requireAdmin('/admin/vendas'))).toBe('/sem-acesso')
  })

  it('deixa o admin passar', () => {
    mocked.getSession.mockReturnValue({ userId: 'a', role: 'ADMIN' })
    expect(() => requireAdmin('/admin/vendas')).not.toThrow()
  })
})
