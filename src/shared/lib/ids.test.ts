import { describe, expect, it } from 'vitest'
import { extractUuids, shortId } from './ids'

describe('shortId', () => {
  it('usa os 8 primeiros caracteres do número', () => {
    expect(shortId('3f9a2c1e-7b0d-4c1a-9e2f-51d0a8c4b7e3')).toBe('3f9a2c1e')
  })
})

describe('extractUuids', () => {
  it('tira os ids da mensagem de itens indisponíveis', () => {
    const message =
      'Cart contains products that are no longer available: 3f9a2c1e-7b0d-4c1a-9e2f-51d0a8c4b7e3, 8c41e07b-1111-4222-8333-944455556666'
    expect(extractUuids(message)).toEqual([
      '3f9a2c1e-7b0d-4c1a-9e2f-51d0a8c4b7e3',
      '8c41e07b-1111-4222-8333-944455556666',
    ])
  })

  it('devolve lista vazia sem ids', () => {
    expect(extractUuids('nada aqui')).toEqual([])
  })
})
