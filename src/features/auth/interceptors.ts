import { installAuthHooks, type AuthHooks } from '@/shared/api/client'
import { accessExpiresAt, announceSessionEnded, getAccessToken, refreshSession } from './session'

const RENEW_BEFORE_MS = 30_000

export const sessionAuthHooks: AuthHooks = {
  getAccessToken,
  async ensureFreshAccess() {
    const expiresAt = accessExpiresAt()
    if (expiresAt === null || expiresAt - Date.now() >= RENEW_BEFORE_MS) return
    await refreshSession()
  },
  async handleUnauthorized() {
    const outcome = await refreshSession()
    if (outcome === 'refreshed') return 'retry'
    if (outcome === 'expired') announceSessionEnded()
    return 'fail'
  },
}

export function installSessionInterceptors(): void {
  installAuthHooks(sessionAuthHooks)
}
