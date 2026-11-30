import type { Role, TokenResponse } from '@/shared/api/types'

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

export function fakeJwt(claims: { sub: string; role?: Role; expInSeconds?: number }): string {
  const now = Math.floor(Date.now() / 1000)
  const payload = {
    iss: 'orderflow',
    sub: claims.sub,
    roles: [claims.role ?? 'USER'],
    iat: now,
    exp: now + (claims.expInSeconds ?? 900),
  }
  return `${base64Url({ alg: 'RS256', kid: 'teste' })}.${base64Url(payload)}.assinatura`
}

export function fakeTokens(
  claims: { sub: string; role?: Role; expInSeconds?: number },
  refreshToken = 'refresh-novo',
): TokenResponse {
  return { token: fakeJwt(claims), type: 'Bearer', expiresIn: 900, refreshToken }
}
