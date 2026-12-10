import { redirect } from '@tanstack/react-router'
import { getSession, type Session } from './session'

const AUTH_PATHS = ['/entrar', '/criar-conta']

export function sanitizeReturnTo(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/'
  const path = value.split(/[?#]/)[0] ?? ''
  if (AUTH_PATHS.includes(path)) return '/'
  return value
}

const ADMIN_HOME = '/admin'

function isAdminPath(value: string): boolean {
  const path = value.split(/[?#]/)[0] ?? ''
  return path === ADMIN_HOME || path.startsWith(`${ADMIN_HOME}/`)
}

export function homeFor(session: Session, returnTo?: string): string {
  const safe = sanitizeReturnTo(returnTo)
  if (session.role === 'ADMIN') return isAdminPath(safe) ? safe : ADMIN_HOME
  return safe
}

export function requireCustomer(href: string): void {
  const session = getSession()
  if (!session) {
    throw redirect({ href: `/entrar?volta=${encodeURIComponent(href)}` })
  }
  if (session.role === 'ADMIN') throw redirect({ href: ADMIN_HOME })
}

export function requireAdmin(href: string): void {
  const session = getSession()
  if (!session) {
    throw redirect({ href: `/entrar?motivo=admin&volta=${encodeURIComponent(href)}` })
  }
  if (session.role !== 'ADMIN') throw redirect({ href: '/sem-acesso' })
}
