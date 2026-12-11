import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as session from './session'
import { homeFor, requireAdmin, requireCustomer, sanitizeReturnTo } from './guards'

vi.mock('./session', () => ({ getSession: vi.fn(), refreshSession: vi.fn() }))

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

describe('renovar antes de mandar para Entrar', () => {
  it('sem sessão e com refresh guardado, renova e deixa o cliente passar', async () => {
    localStorage.setItem('orderflow.refresh', 'refresh-guardado')
    mocked.getSession.mockReturnValueOnce(null).mockReturnValue({ userId: 'c', role: 'USER' })
    mocked.refreshSession.mockResolvedValue('refreshed')
    await expect(requireCustomer('/carrinho')).resolves.toBeUndefined()
    expect(mocked.refreshSession).toHaveBeenCalledTimes(1)
  })

  it('se a renovação não volta, manda para Entrar como antes', async () => {
    localStorage.setItem('orderflow.refresh', 'refresh-guardado')
    mocked.getSession.mockReturnValue(null)
    mocked.refreshSession.mockResolvedValue('unavailable')
    const result = await Promise.resolve()
      .then(() => requireCustomer('/carrinho'))
      .catch((error: { options?: { href?: string } }) => error.options?.href)
    expect(result).toBe('/entrar?volta=%2Fcarrinho')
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
