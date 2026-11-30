import { isAxiosError } from 'axios'
import { useSyncExternalStore } from 'react'
import { api } from './client'

export type ConnectionStatus = 'online' | 'offline'

const PROBE_INTERVAL_MS = 10_000

let status: ConnectionStatus = 'online'
let probe: ReturnType<typeof setInterval> | null = null
const statusListeners = new Set<() => void>()
const reconnectListeners = new Set<() => void>()

function setStatus(next: ConnectionStatus) {
  if (status === next) return
  status = next
  statusListeners.forEach((listener) => listener())
}

function startProbe() {
  if (probe) return
  probe = setInterval(() => {
    api.get('/products', { params: { page: 0, size: 1 } }).catch(() => undefined)
  }, PROBE_INTERVAL_MS)
}

function stopProbe() {
  if (!probe) return
  clearInterval(probe)
  probe = null
}

function markOnline() {
  if (status === 'online') return
  stopProbe()
  setStatus('online')
  reconnectListeners.forEach((listener) => listener())
}

function markOffline() {
  setStatus('offline')
  startProbe()
}

api.interceptors.response.use(
  (response) => {
    markOnline()
    return response
  },
  (error: unknown) => {
    if (isAxiosError(error) && error.response) markOnline()
    else if (isAxiosError(error) && error.code === 'ERR_NETWORK') markOffline()
    throw error
  },
)

export function getConnectionStatus(): ConnectionStatus {
  return status
}

function subscribe(listener: () => void): () => void {
  statusListeners.add(listener)
  return () => statusListeners.delete(listener)
}

export function useConnectionStatus(): ConnectionStatus {
  return useSyncExternalStore(subscribe, getConnectionStatus, () => 'online' as const)
}

export function onReconnect(listener: () => void): () => void {
  reconnectListeners.add(listener)
  return () => reconnectListeners.delete(listener)
}
