import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysInclusive,
  formatClock,
  formatDate,
  formatDateTime,
  formatDayTime,
  formatShortDate,
  isIsoDate,
  parseBrDate,
  parseInstant,
  todayInSaoPaulo,
} from './dates'

describe('todayInSaoPaulo', () => {
  it('ainda é o dia anterior em São Paulo logo depois da meia-noite UTC', () => {
    expect(todayInSaoPaulo(new Date('2026-12-01T01:30:00Z'))).toBe('2026-11-30')
  })
})

describe('addDays', () => {
  it('volta 29 dias', () => {
    expect(addDays('2026-11-30', -29)).toBe('2026-11-01')
  })

  it('vira o mês', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  })
})

describe('daysInclusive', () => {
  it('conta as duas pontas', () => {
    expect(daysInclusive('2025-12-01', '2026-12-01')).toBe(366)
  })
})

describe('isIsoDate', () => {
  it('aceita uma data que existe', () => {
    expect(isIsoDate('2026-11-30')).toBe(true)
  })

  it.each(['2026-02-30', '2026-13-01', '2026-1-01', '', 20261130])('recusa %s', (value) => {
    expect(isIsoDate(value)).toBe(false)
  })
})

describe('parseBrDate', () => {
  it('lê dd/mm/aaaa', () => {
    expect(parseBrDate('03/11/2026')).toBe('2026-11-03')
  })

  it('recusa um dia que não existe', () => {
    expect(parseBrDate('31/02/2026')).toBeNull()
  })

  it('recusa texto incompleto', () => {
    expect(parseBrDate('03/11/20')).toBeNull()
  })
})

describe('formatDate e formatShortDate', () => {
  it('mostra a data inteira', () => {
    expect(formatDate('2026-11-03')).toBe('03/11/2026')
  })

  it('mostra dia e mês', () => {
    expect(formatShortDate('2026-11-03')).toBe('03/11')
  })
})

describe('formatClock', () => {
  it('mostra a hora no fuso de São Paulo', () => {
    expect(formatClock(Date.parse('2026-11-30T17:32:00Z'))).toBe('14:32')
  })
})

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
