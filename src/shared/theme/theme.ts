import { useSyncExternalStore } from 'react'
import { localStore, STORAGE_KEYS } from '@/shared/lib/storage'

export type ThemePreference = 'system' | 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

function isPreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

function prefersDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches
}

export function getThemePreference(): ThemePreference {
  const stored = localStore.get(STORAGE_KEYS.theme)
  return isPreference(stored) ? stored : 'system'
}

export function resolveTheme(preference: ThemePreference, dark: boolean): 'light' | 'dark' {
  if (preference === 'system') return dark ? 'dark' : 'light'
  return preference
}

export function applyTheme(preference: ThemePreference = getThemePreference()): void {
  document.documentElement.dataset.theme = resolveTheme(preference, prefersDark())
}

export function setThemePreference(preference: ThemePreference): void {
  localStore.set(STORAGE_KEYS.theme, preference)
  applyTheme(preference)
  listeners.forEach((listener) => listener())
}

export function followSystemTheme(): () => void {
  const media = window.matchMedia(DARK_QUERY)
  const onSystemChange = () => applyTheme()
  media.addEventListener('change', onSystemChange)
  return () => media.removeEventListener('change', onSystemChange)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const preference = useSyncExternalStore(subscribe, getThemePreference, () => 'system' as const)
  return [preference, setThemePreference]
}
