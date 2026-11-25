import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as session from './session'
import { sessionAuthHooks } from './interceptors'

vi.mock('./session', () => ({
  accessExpiresAt: vi.fn(),
  announceSessionEnded: vi.fn(),
  getAccessToken: vi.fn(),
  refreshSession: vi.fn(),
}))

const mocked = vi.mocked(session)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
})

describe('ensureFreshAccess', () => {
  it('renova quando o access vence em menos de 30 s', async () => {
    mocked.accessExpiresAt.mockReturnValue(1_029_999)
    mocked.refreshSession.mockResolvedValue('refreshed')
    await sessionAuthHooks.ensureFreshAccess()
    expect(mocked.refreshSession).toHaveBeenCalledTimes(1)
  })

  it('não renova com folga de 30 s ou mais', async () => {
    mocked.accessExpiresAt.mockReturnValue(1_030_000)
    await sessionAuthHooks.ensureFreshAccess()
    expect(mocked.refreshSession).not.toHaveBeenCalled()
  })

  it('não renova sem sessão', async () => {
    mocked.accessExpiresAt.mockReturnValue(null)
    await sessionAuthHooks.ensureFreshAccess()
    expect(mocked.refreshSession).not.toHaveBeenCalled()
  })
})

describe('handleUnauthorized', () => {
  it('pede para repetir quando renovou', async () => {
    mocked.refreshSession.mockResolvedValue('refreshed')
    await expect(sessionAuthHooks.handleUnauthorized()).resolves.toBe('retry')
    expect(mocked.announceSessionEnded).not.toHaveBeenCalled()
  })

  it('encerra a sessão quando ela expirou', async () => {
    mocked.refreshSession.mockResolvedValue('expired')
    await expect(sessionAuthHooks.handleUnauthorized()).resolves.toBe('fail')
    expect(mocked.announceSessionEnded).toHaveBeenCalledTimes(1)
  })

  it.each(['unavailable', 'uncertain'] as const)(
    'falha sem encerrar a sessão quando o refresh deu %s',
    async (outcome) => {
      mocked.refreshSession.mockResolvedValue(outcome)
      await expect(sessionAuthHooks.handleUnauthorized()).resolves.toBe('fail')
      expect(mocked.announceSessionEnded).not.toHaveBeenCalled()
    },
  )
})
