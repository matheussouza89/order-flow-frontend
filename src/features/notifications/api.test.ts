import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installSessionInterceptors, signIn } from '@/features/auth'
import { db } from '@/mocks/db'
import { mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import type { NotificationResponse } from '@/shared/api/types'
import {
  fetchNotificationCount,
  fetchNotifications,
  importContacts,
  importText,
  showsLastError,
} from './api'

function captureRequests() {
  const calls: string[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    calls.push(`${request.method} ${url.pathname}${decodeURIComponent(url.search)}`)
  })
  return calls
}

function notification(index: number): NotificationResponse {
  return {
    id: `n-${index}`,
    orderId: `0000000${index}-0000-4000-8000-000000000000`,
    orderStatus: 'CONFIRMED',
    state: 'SENT',
    attempts: 1,
    lastError: null,
    updatedAt: '2026-11-19T11:12:00Z',
  }
}

beforeEach(() => {
  installSessionInterceptors()
  signIn(mockTokens('admin', 'ADMIN'))
})

afterEach(() => {
  server.events.removeAllListeners()
})

describe('API de notificações', () => {
  it('lê um estado, 20 por página, dos mais recentes', async () => {
    const calls = captureRequests()
    await fetchNotifications('FAILED', 2)
    expect(calls).toEqual([
      'GET /admin/notifications?state=FAILED&page=1&size=20&sort=updatedAt,desc&sort=id,asc',
    ])
  })

  it('conta um estado com size=1 e devolve o total', async () => {
    db.notifications = [notification(1), notification(2), notification(3)]
    const calls = captureRequests()
    await expect(fetchNotificationCount('SENT')).resolves.toBe(3)
    expect(calls).toEqual(['GET /admin/notifications?state=SENT&page=0&size=1'])
  })

  it('importa os contatos', async () => {
    const calls = captureRequests()
    await importContacts()
    expect(calls).toEqual(['POST /admin/notifications/contacts/import'])
  })
})

describe('importText', () => {
  it.each([
    [0, 'Nenhum contato novo para importar.'],
    [1, '1 contato importado.'],
    [5, '5 contatos importados.'],
  ])('%i importados', (imported, text) => {
    expect(importText({ imported })).toBe(text)
  })
})

describe('showsLastError', () => {
  it.each([
    ['FAILED', true],
    ['PENDING', true],
    ['SENT', false],
    ['NO_RECIPIENT', false],
    ['SUPERSEDED', false],
  ] as const)('%s → %s', (state, shown) => {
    expect(showsLastError(state)).toBe(shown)
  })
})
