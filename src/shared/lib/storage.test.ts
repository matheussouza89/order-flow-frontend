import { describe, expect, it, vi } from 'vitest'
import { localStore, priceSnapshotKey, sessionStore, STORAGE_KEYS } from './storage'

describe('localStore', () => {
  it('guarda e lê um valor', () => {
    localStore.set('chave', 'valor')
    expect(localStore.get('chave')).toBe('valor')
    localStore.remove('chave')
    expect(localStore.get('chave')).toBeNull()
  })

  it('devolve null e não lança quando o navegador bloqueia o storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(localStore.get('chave')).toBeNull()
    expect(() => localStore.set('chave', 'valor')).not.toThrow()
  })
})

describe('sessionStore', () => {
  it('usa o sessionStorage', () => {
    sessionStore.set('chave', 'valor')
    expect(sessionStorage.getItem('chave')).toBe('valor')
  })
})

describe('chaves', () => {
  it('têm os nomes combinados no plano', () => {
    expect(STORAGE_KEYS).toEqual({
      refresh: 'orderflow.refresh',
      refreshUncertainAt: 'orderflow.refresh-uncertain-at',
      theme: 'orderflow.theme',
      addIntent: 'orderflow.add-intent',
    })
    expect(priceSnapshotKey('abc')).toBe('orderflow.price-snapshot.abc')
  })
})
