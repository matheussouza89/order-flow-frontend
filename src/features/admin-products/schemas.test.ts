import { describe, expect, it } from 'vitest'
import { parsePrice, productFormSchema, toProductRequest, translateProductError } from './schemas'
import { adminProductsSearchSchema } from './search'

function errorsOf(values: { name: string; description: string; price: string }) {
  const result = productFormSchema.safeParse(values)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]))
}

const valid = { name: 'Mouse sem fio', description: '', price: '279,90' }

describe('parsePrice', () => {
  it.each(['1.599,90', '1599.9', '1 599,90', 'R$ 1.599,90'])('%s vale 1599.9', (text) => {
    expect(parsePrice(text)).toBe(1599.9)
  })

  it('aceita vírgula decimal sem milhar', () => {
    expect(parsePrice('10,5')).toBe(10.5)
  })

  it.each(['abc', '1.599.90'])('%s não é preço', (text) => {
    expect(parsePrice(text)).toBeNull()
  })
})

describe('productFormSchema', () => {
  it('mostra todos os erros juntos', () => {
    expect(errorsOf({ name: '   ', description: 'a'.repeat(1001), price: '' })).toEqual({
      name: 'Informe o nome do produto.',
      description: 'Use até 1000 caracteres.',
      price: 'Informe o preço.',
    })
  })

  it('nome tem até 150 caracteres', () => {
    expect(errorsOf({ ...valid, name: 'a'.repeat(151) })).toEqual({
      name: 'Use até 150 caracteres.',
    })
  })

  it.each([
    ['0', 'O preço precisa ser maior que zero.'],
    ['0,00', 'O preço precisa ser maior que zero.'],
    ['0,001', 'Use no máximo duas casas decimais.'],
    ['1.599', 'Escreva o preço como 1.599,90.'],
    ['1.500', 'Escreva o preço como 1.599,90.'],
    ['10.000.000', 'Escreva o preço como 1.599,90.'],
    ['abc', 'Escreva o preço como 1.599,90.'],
    ['10.000.000.000,00', 'O preço passou do limite aceito.'],
  ])('preço %s', (price, message) => {
    expect(errorsOf({ ...valid, price })).toEqual({ price: message })
  })

  it('aceita um produto válido', () => {
    expect(errorsOf(valid)).toEqual({})
  })
})

describe('toProductRequest', () => {
  it('apara o nome e a descrição, e descrição vazia vira null', () => {
    expect(toProductRequest({ name: '  Mouse  ', description: '  ', price: '279,90' })).toEqual({
      name: 'Mouse',
      description: null,
      price: 279.9,
    })
  })
})

describe('adminProductsSearchSchema', () => {
  it('página inválida vira 1', () => {
    expect(adminProductsSearchSchema.parse({ page: 'abc' })).toEqual({ page: 1 })
  })
})

describe('translateProductError', () => {
  it('traduz o erro de preço do servidor', () => {
    expect(translateProductError('Product price cannot be negative')).toBe(
      'O preço precisa ser maior que zero.',
    )
  })
})
