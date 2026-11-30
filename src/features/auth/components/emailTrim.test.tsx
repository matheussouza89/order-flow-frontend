import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

describe('e-mail com espaço nas pontas', () => {
  it('Entrar envia o e-mail sem os espaços', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(`${API_URL}/auth/login`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(mockTokens())
      }),
    )
    const user = userEvent.setup()
    const { router } = await renderRoute('/entrar')
    await user.type(screen.getByLabelText('E-mail'), ' ana@exemplo.com ')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(bodies).toEqual([{ email: 'ana@exemplo.com', password: 'segredo123' }])
  })

  it('Criar conta aceita e envia o e-mail sem os espaços', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(`${API_URL}/auth/register`, async ({ request }) => {
        const body = (await request.json()) as { email: string }
        bodies.push(body.email)
        return HttpResponse.json(
          { id: 'c', name: 'Ana', email: body.email, createdAt: '', updatedAt: '' },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    await renderRoute('/criar-conta')
    await user.type(screen.getByLabelText('Nome'), 'Ana')
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com ')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(bodies).toEqual(['ana@exemplo.com']))
    expect(screen.queryByText('Escreva o e-mail completo, como nome@exemplo.com.')).toBeNull()
  })
})
