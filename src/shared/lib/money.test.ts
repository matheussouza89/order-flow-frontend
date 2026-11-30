import { describe, expect, it } from 'vitest'
import { formatMoney, toCents } from './money'

describe('formatMoney', () => {
  it('formata em reais com separador de milhar e duas casas', () => {
    expect(formatMoney(1234.56)).toBe('R$ 1.234,56')
  })

  it('completa os centavos de um valor inteiro', () => {
    expect(formatMoney(100)).toBe('R$ 100,00')
  })
})

describe('toCents', () => {
  it('arredonda para centavos inteiros', () => {
    expect(toCents(0.1 + 0.2)).toBe(30)
  })
})
