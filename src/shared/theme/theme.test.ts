import { describe, expect, it } from 'vitest'
import { getThemePreference, resolveTheme, setThemePreference } from './theme'

describe('resolveTheme', () => {
  it('segue o sistema quando a preferência é sistema', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('respeita a escolha manual', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

describe('setThemePreference', () => {
  it('grava a escolha e aplica o tema no html', () => {
    setThemePreference('dark')
    expect(localStorage.getItem('orderflow.theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('getThemePreference', () => {
  it('trata valor inválido guardado como sistema', () => {
    localStorage.setItem('orderflow.theme', 'roxo')
    expect(getThemePreference()).toBe('system')
  })

  it('começa em sistema sem nada guardado', () => {
    expect(getThemePreference()).toBe('system')
  })
})
