import { useSyncExternalStore } from 'react'

export type CheckoutStatus = 'idle' | 'sending' | 'uncertain' | 'phantoms-removed' | 'failed'

export type CheckoutState = {
  status: CheckoutStatus
  removedCount: number
  failure: string | null
  episodeStartedAt: number | null
}

const INITIAL: CheckoutState = {
  status: 'idle',
  removedCount: 0,
  failure: null,
  episodeStartedAt: null,
}

let state: CheckoutState = INITIAL
const listeners = new Set<() => void>()

export function getCheckoutState(): CheckoutState {
  return state
}

export function setCheckoutState(next: Partial<CheckoutState>): void {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

export function resetCheckoutState(): void {
  setCheckoutState(INITIAL)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCheckoutState(): CheckoutState {
  return useSyncExternalStore(subscribe, getCheckoutState, () => INITIAL)
}

export function isLocked(current: CheckoutState): boolean {
  return current.status === 'uncertain' || current.status === 'sending'
}

export function useCheckoutLocked(): boolean {
  return isLocked(useCheckoutState())
}
