import axios, { isAxiosError, type InternalAxiosRequestConfig } from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    noRetryAfterRefresh?: boolean
    retriedAfterRefresh?: boolean
  }
}

export type AuthHooks = {
  getAccessToken(): string | null
  ensureFreshAccess(): Promise<void>
  handleUnauthorized(): Promise<'retry' | 'fail'>
}

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
  paramsSerializer: { indexes: null },
})

let authHooks: AuthHooks | null = null

export function installAuthHooks(hooks: AuthHooks | null): void {
  authHooks = hooks
}

function pathOf(url: string): string {
  return url.startsWith(API_URL) ? url.slice(API_URL.length) : url
}

export function isPublicRequest(method: string, url: string): boolean {
  const path = pathOf(url)
  if (path.startsWith('/auth/')) return true
  const isProducts = path === '/products' || /^\/products[/?]/.test(path)
  return method.toLowerCase() === 'get' && isProducts
}

function isPublic(config: InternalAxiosRequestConfig): boolean {
  return isPublicRequest(config.method ?? 'get', config.url ?? '')
}

api.interceptors.request.use(async (config) => {
  if (!authHooks || isPublic(config)) {
    config.headers.delete('Authorization')
    return config
  }
  await authHooks.ensureFreshAccess()
  const token = authHooks.getAccessToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401 || !error.config || !authHooks) {
    throw error
  }
  const config = error.config
  if (isPublic(config) || config.retriedAfterRefresh) throw error
  const outcome = await authHooks.handleUnauthorized()
  if (outcome !== 'retry' || config.noRetryAfterRefresh) throw error
  config.retriedAfterRefresh = true
  return api.request(config)
})
