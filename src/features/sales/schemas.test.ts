import { describe, expect, it } from 'vitest'
import { periodErrors, resolvePeriod } from './schemas'
import { salesSearchSchema } from './search'

const TODAY = '2026-11-30'
const DEFAULT_PERIOD = { from: '2026-11-01', to: '2026-11-30' }

describe('resolvePeriod', () => {
  it('sem período, abre nos últimos 30 dias até hoje', () => {
    expect(resolvePeriod({}, TODAY)).toEqual(DEFAULT_PERIOD)
  })

  it('mantém um período válido', () => {
    expect(resolvePeriod({ de: '2026-11-10', ate: '2026-11-20' }, TODAY)).toEqual({
      from: '2026-11-10',
      to: '2026-11-20',
    })
  })

  it.each([
    [{ de: '2026-13-45' }],
    [{ de: '2026-11-20', ate: '2026-11-10' }],
    [{ de: '2025-01-01', ate: '2026-11-30' }],
  ])('volta ao padrão com %o', (search) => {
    expect(resolvePeriod(search, TODAY)).toEqual(DEFAULT_PERIOD)
  })

  it('aceita 366 dias', () => {
    expect(resolvePeriod({ de: '2025-12-01', ate: '2026-12-01' }, TODAY)).toEqual({
      from: '2025-12-01',
      to: '2026-12-01',
    })
  })
})

describe('periodErrors', () => {
  it('pede as duas datas', () => {
    expect(periodErrors('', '')).toEqual({
      de: 'Informe a data de início.',
      ate: 'Informe a data de fim.',
    })
  })

  it('início depois do fim', () => {
    expect(periodErrors('2026-11-20', '2026-11-10')).toEqual({
      de: 'O início precisa ser até o fim.',
    })
  })

  it('mais de 366 dias', () => {
    expect(periodErrors('2025-11-30', '2026-12-01')).toEqual({
      ate: 'Escolha um período de até 366 dias.',
    })
  })

  it('período válido não tem erro', () => {
    expect(periodErrors('2026-11-10', '2026-11-20')).toEqual({})
  })
})

describe('salesSearchSchema', () => {
  it('guarda as datas como texto', () => {
    expect(salesSearchSchema.parse({ de: '2026-11-10', ate: '2026-11-20' })).toEqual({
      de: '2026-11-10',
      ate: '2026-11-20',
    })
  })
})
