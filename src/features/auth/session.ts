import { useSyncExternalStore } from 'react'
import { toApiFailure } from '@/shared/api/failure'
import type { JwtPayload, Role, TokenResponse } from '@/shared/api/types'
import { localStore, STORAGE_KEYS } from '@/shared/lib/storage'
import { logout, refreshTokens } from './api'

export type Session = { userId: string; role: Role }
export type RefreshOutcome = 'refreshed' | 'expired' | 'unavailable' | 'uncertain'

const LOCK_NAME = 'orderflow-refresh'
const UNCERTAIN_WAIT_MS = 5_000

let accessToken: string | null = null
let accessExpiresAtMs: number | null = null
let current: Session | null = null
let ready = false
let inFlight: Promise<RefreshOutcome> | null = null
const listeners = new Set<() => void>()
const endedListeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

function decodeJwt(token: string): JwtPayload {
  const payload = token.split('.')[1] ?? ''
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const json = new TextDecoder().decode(Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)))
  return JSON.parse(json) as JwtPayload
}

function clearLocal() {
  accessToken = null
  accessExpiresAtMs = null
  if (current === null) return
  current = null
  notify()
}

export function signIn(tokens: TokenResponse): void {
  const payload = decodeJwt(tokens.token)
  localStore.set(STORAGE_KEYS.refresh, tokens.refreshToken)
  localStore.remove(STORAGE_KEYS.refreshUncertainAt)
  accessToken = tokens.token
  accessExpiresAtMs = Date.now() + tokens.expiresIn * 1000
  current = { userId: payload.sub, role: payload.roles[0] ?? 'USER' }
  notify()
}

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks
  if (!locks) return task()
  return locks.request(LOCK_NAME, task) as Promise<T>
}

function waitingAfterUncertain(): boolean {
  const mark = Number(localStore.get(STORAGE_KEYS.refreshUncertainAt))
  return Number.isFinite(mark) && mark > 0 && Date.now() - mark < UNCERTAIN_WAIT_MS
}

async function runRefresh(): Promise<RefreshOutcome> {
  return withLock(async () => {
    const refreshToken = localStore.get(STORAGE_KEYS.refresh)
    if (!refreshToken) {
      clearLocal()
      return 'expired'
    }
    if (waitingAfterUncertain()) return 'uncertain'
    try {
      signIn(await refreshTokens(refreshToken))
      return 'refreshed'
    } catch (error) {
      const failure = toApiFailure(error)
      if (failure.kind === 'http' && failure.status === 401) {
        localStore.remove(STORAGE_KEYS.refresh)
        localStore.remove(STORAGE_KEYS.refreshUncertainAt)
        clearLocal()
        return 'expired'
      }
      if (failure.kind === 'http' && (failure.status === 503 || failure.status < 500)) {
        return 'unavailable'
      }
      localStore.set(STORAGE_KEYS.refreshUncertainAt, String(Date.now()))
      return 'uncertain'
    }
  })
}

export function refreshSession(): Promise<RefreshOutcome> {
  inFlight ??= runRefresh().finally(() => {
    inFlight = null
  })
  return inFlight
}

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEYS.refresh && event.newValue !== null && current === null) {
    void refreshSession()
    return
  }
  const cleared = event.key === null
  const refreshRemoved = event.key === STORAGE_KEYS.refresh && event.newValue === null
  if (!cleared && !refreshRemoved) return
  const hadSession = current !== null
  clearLocal()
  if (hadSession) announceSessionEnded()
})

export async function initSession(): Promise<void> {
  if (localStore.get(STORAGE_KEYS.refresh)) await refreshSession()
  ready = true
  notify()
}

export async function signOut(): Promise<void> {
  clearLocal()
  const refreshToken = await withLock(async () => {
    const stored = localStore.get(STORAGE_KEYS.refresh)
    localStore.remove(STORAGE_KEYS.refresh)
    localStore.remove(STORAGE_KEYS.refreshUncertainAt)
    clearLocal()
    return stored
  })
  if (!refreshToken) return
  try {
    await logout(refreshToken)
  } catch {
    return
  }
}

export function getAccessToken(): string | null {
  return accessToken
}

export function accessExpiresAt(): number | null {
  return accessExpiresAtMs
}

export function getSession(): Session | null {
  return current
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession, () => null)
}

export function useSessionReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  )
}

export function onSessionEnded(handler: () => void): () => void {
  endedListeners.add(handler)
  return () => endedListeners.delete(handler)
}

export function announceSessionEnded(): void {
  endedListeners.forEach((handler) => handler())
}
