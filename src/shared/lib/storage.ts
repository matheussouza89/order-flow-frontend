export const STORAGE_KEYS = {
  refresh: 'orderflow.refresh',
  refreshUncertainAt: 'orderflow.refresh-uncertain-at',
  theme: 'orderflow.theme',
  addIntent: 'orderflow.add-intent',
} as const

export function priceSnapshotKey(orderId: string): string {
  return `orderflow.price-snapshot.${orderId}`
}

export type SafeStore = {
  get(key: string): string | null
  set(key: string, value: string): void
  remove(key: string): void
}

function safeStore(pick: () => Storage): SafeStore {
  return {
    get(key) {
      try {
        return pick().getItem(key)
      } catch {
        return null
      }
    },
    set(key, value) {
      try {
        pick().setItem(key, value)
      } catch {
        return
      }
    },
    remove(key) {
      try {
        pick().removeItem(key)
      } catch {
        return
      }
    },
  }
}

export const localStore = safeStore(() => window.localStorage)
export const sessionStore = safeStore(() => window.sessionStorage)
