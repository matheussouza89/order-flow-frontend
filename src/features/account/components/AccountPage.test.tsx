import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { getSession } from '@/features/auth'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }

function trackPuts() {
  const puts: { path: string; body: unknown }[] = []
  server.use(
    http.put(`${API_URL}/users/:id/:field`, async ({ request, params }) => {
      const body = await request.json()
      puts.push({ path: new URL(request.url).pathname, body })
      if (
        params.field === 'email' &&
        (body as { email: string }).email === 'repetido@exemplo.com'
      ) {
        return HttpResponse.json(
          { status: 409, message: 'Email repetido@exemplo.com is already registered', errors: {} },
          { status: 409 },
        )
      }
      return HttpResponse.json({
        id: 'cliente-1',
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        createdAt: '2026-11-01T12:00:00Z',
        updatedAt: '2026-11-01T12:00:00Z',
      })
    }),
  )
  return puts
}

describe('Conta', () => {
  it('carrega os dados e tem um formulário por dado', async () => {
    await renderRoute('/conta', { session: customer })
    expect(await screen.findByLabelText('Nome')).toHaveValue('Ana Souza')
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com')
    for (const name of ['Salvar nome', 'Salvar e-mail', 'Trocar senha']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('salva só o nome e confirma', async () => {
    const puts = trackPuts()
    const user = userEvent.setup()
    await renderRoute('/conta', { session: customer })
    const name = await screen.findByLabelText('Nome')
    await user.clear(name)
    await user.type(name, 'Ana Lima')
    await user.click(screen.getByRole('button', { name: 'Salvar nome' }))
    expect(await screen.findByText('Nome salvo')).toBeInTheDocument()
    expect(puts).toEqual([{ path: '/users/cliente-1/name', body: { name: 'Ana Lima' } }])
  })

  it('com 504 ao salvar, diz que o serviço não respondeu', async () => {
    server.use(
      http.put(`${API_URL}/users/:id/name`, () =>
        HttpResponse.json({ message: 'Gateway Timeout' }, { status: 504 }),
      ),
    )
    const user = userEvent.setup()
    await renderRoute('/conta', { session: customer })
    const name = await screen.findByLabelText('Nome')
    await user.clear(name)
    await user.type(name, 'Ana Lima')
    await user.click(screen.getByRole('button', { name: 'Salvar nome' }))
    expect(
      await screen.findByText('O serviço de contas não respondeu. Tente de novo em instantes.'),
    ).toBeInTheDocument()
  })

  it('avisa antes que o e-mail troca na hora', async () => {
    await renderRoute('/conta', { session: customer })
    expect(
      await screen.findByText(
        'Vale na hora: o próximo login usa o e-mail novo, e os avisos de pedido vão para ele.',
      ),
    ).toBeInTheDocument()
  })

  it('mostra no e-mail quando ele já tem conta', async () => {
    trackPuts()
    const user = userEvent.setup()
    await renderRoute('/conta', { session: customer })
    const email = await screen.findByLabelText('E-mail')
    await user.clear(email)
    await user.type(email, 'repetido@exemplo.com')
    await user.click(screen.getByRole('button', { name: 'Salvar e-mail' }))
    expect(
      await screen.findByText('Este e-mail já tem conta. Entre ou use outro e-mail.'),
    ).toBeInTheDocument()
  })

  it('avisa sobre outros aparelhos e valida a senha sem chamar a API', async () => {
    const puts = trackPuts()
    const user = userEvent.setup()
    await renderRoute('/conta', { session: customer })
    expect(
      await screen.findByText(
        'Mínimo de 8 caracteres. Aparelhos já conectados continuam conectados.',
      ),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Senha nova'), '1234')
    await user.click(screen.getByRole('button', { name: 'Trocar senha' }))
    expect(
      await screen.findByText('A senha precisa de pelo menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(puts).toEqual([])
  })

  it('Sair encerra a sessão', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/conta', { session: customer })
    await screen.findByLabelText('Nome')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(getSession()).toBeNull()
  })
})
