import { describe, expect, it } from 'vitest'
import { ADMIN_PAGE_SIZE, pageParam } from './pageSearch'

describe('pageParam', () => {
  it.each(['abc', 0, -1, '1.5'])('transforma %s em 1', (value) => {
    expect(pageParam.parse(value)).toBe(1)
  })

  it('lê o número da página', () => {
    expect(pageParam.parse('3')).toBe(3)
  })

  it('começa na página 1', () => {
    expect(pageParam.parse(undefined)).toBe(1)
  })
})

describe('ADMIN_PAGE_SIZE', () => {
  it('é 20', () => {
    expect(ADMIN_PAGE_SIZE).toBe(20)
  })
})
