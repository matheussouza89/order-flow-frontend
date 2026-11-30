import { waitFor } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL, api } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

describe('sessão encerrada', () => {
  it('leva para Entrar com o aviso e a volta para a tela atual', async () => {
    server.use(
      http.get(`${API_URL}/cart`, () => errorBody(401)),
      http.post(`${API_URL}/auth/refresh`, () => errorBody(401, 'Invalid refresh token')),
    )
    const { router } = await renderRoute('/carrinho', {
      session: { userId: 'cliente-1', role: 'USER' },
    })
    await api.get('/cart').catch(() => undefined)
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(router.state.location.search).toEqual({ motivo: 'sessao', volta: '/carrinho' })
  })
})
