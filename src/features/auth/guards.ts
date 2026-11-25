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

export function homeFor(session: Session, returnTo?: string): string {
  if (session.role === 'ADMIN') return '/'
  return sanitizeReturnTo(returnTo)
}

export function requireCustomer(href: string): void {
  const session = getSession()
  if (!session) {
    throw redirect({ href: `/entrar?volta=${encodeURIComponent(href)}` })
  }
  if (session.role === 'ADMIN') throw redirect({ href: '/' })
}
