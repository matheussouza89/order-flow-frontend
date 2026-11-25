import { describe, expect, it } from 'vitest'
import { formatDateTime, formatDayTime, parseInstant } from './dates'

describe('formatDateTime', () => {
  it('mostra data e hora no fuso de São Paulo', () => {
    expect(formatDateTime('2026-11-18T17:32:05Z')).toBe('18/11/2026, 14:32')
  })

  it.each([
    '2026-11-18T17:32:05.123Z',
    '2026-11-18T17:32:05.123456Z',
    '2026-11-18T17:32:05.123456789Z',
  ])('aceita fração de segundo com várias casas: %s', (iso) => {
    expect(formatDateTime(iso)).toBe('18/11/2026, 14:32')
  })

  it('vira o dia no fuso de São Paulo, não em UTC', () => {
    expect(formatDateTime('2026-11-19T02:10:00Z')).toBe('18/11/2026, 23:10')
  })
})

describe('formatDayTime', () => {
  it('mostra dia, mês e hora', () => {
    expect(formatDayTime('2026-11-18T17:32:05Z')).toBe('18/11, 14:32')
  })
})

describe('parseInstant', () => {
  it('não devolve data inválida com nove casas na fração', () => {
    expect(Number.isNaN(parseInstant('2026-11-18T17:32:05.123456789Z').getTime())).toBe(false)
  })
})
