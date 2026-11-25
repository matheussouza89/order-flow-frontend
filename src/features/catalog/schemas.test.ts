import { describe, expect, it } from 'vitest'
import { catalogSearchSchema, sortParams } from './schemas'

describe('catalogSearchSchema', () => {
  it('corrige página e ordenação inválidas para o padrão', () => {
    expect(catalogSearchSchema.parse({ page: 'abc', sort: 'xyz' })).toEqual({
      page: 1,
      sort: 'novos',
    })
  })

  it.each([-1, 0, '-3'])('troca a página %s pela primeira', (page) => {
    expect(catalogSearchSchema.parse({ page }).page).toBe(1)
  })

  it('aceita a página vinda da URL como texto', () => {
    expect(catalogSearchSchema.parse({ page: '3' }).page).toBe(3)
  })

  it('usa o padrão sem parâmetros', () => {
    expect(catalogSearchSchema.parse({})).toEqual({ page: 1, sort: 'novos' })
  })
})

describe('sortParams', () => {
  it.each([
    ['novos', ['createdAt,desc', 'id,asc']],
    ['menor-preco', ['price,asc', 'id,asc']],
    ['maior-preco', ['price,desc', 'id,asc']],
    ['nome', ['name,asc', 'id,asc']],
  ] as const)('%s → %o', (sort, expected) => {
    expect(sortParams(sort)).toEqual(expected)
  })
})
