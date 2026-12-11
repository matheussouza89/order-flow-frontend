import { describe, expect, it } from 'vitest'
import { declineText } from './declineText'
import { pollDelay } from './schedule'

describe('pollDelay', () => {
  it.each([
    [0, 1000],
    [14_999, 1000],
    [15_000, 3000],
    [59_999, 3000],
    [60_000, false],
  ] as const)('%i ms → %s', (elapsed, expected) => {
    expect(pollDelay(elapsed)).toBe(expected)
  })
})

describe('declineText', () => {
  it('traduz o código conhecido', () => {
    expect(declineText('insufficient_funds')).toBe('saldo insuficiente')
  })

  it.each(['do_not_honor', null, 'constructor', '__proto__', 'toString'])(
    'usa o texto padrão para %s',
    (reason) => {
      expect(declineText(reason)).toBe('o banco não informou o motivo')
    },
  )
})
