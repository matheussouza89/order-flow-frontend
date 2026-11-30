import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { errorBody, mockTokens } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

async function submit(values: { name?: string; email?: string; password?: string }) {
  const user = userEvent.setup()
  if (values.name) await user.type(screen.getByLabelText('Nome'), values.name)
  if (values.email) await user.type(screen.getByLabelText('E-mail'), values.email)
  if (values.password) await user.type(screen.getByLabelText('Senha'), values.password)
  await user.click(screen.getByRole('button', { name: 'Criar conta' }))
}

describe('Criar conta', () => {
  it('mostra todos os erros juntos, em português', async () => {
    await renderRoute('/criar-conta')
    await submit({ email: 'ana@exemplo', password: '1234' })
    expect(await screen.findByText('Informe seu nome.')).toBeInTheDocument()
    expect(
      screen.getByText('Escreva o e-mail completo, como nome@exemplo.com.'),
    ).toBeInTheDocument()
    expect(screen.getByText('A senha precisa de pelo menos 8 caracteres.')).toBeInTheDocument()
  })

  it('recusa senha acima de 72 bytes', async () => {
    await renderRoute('/criar-conta')
    await submit({ name: 'Ana', email: 'ana@exemplo.com', password: 'ã'.repeat(37) })
    expect(await screen.findByText('A senha passou do tamanho aceito.')).toBeInTheDocument()
  })

  it('mostra no e-mail quando ele já tem conta', async () => {
    await renderRoute('/criar-conta')
    await submit({ name: 'Ana', email: 'repetido@exemplo.com', password: 'segredo123' })
    expect(
      await screen.findByText('Este e-mail já tem conta. Entre ou use outro e-mail.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('nunca mostra a mensagem crua da API', async () => {
    server.use(
      http.post(`${API_URL}/auth/register`, () =>
        errorBody(400, 'surname: Something odd', { surname: 'Something odd' }),
      ),
    )
    await renderRoute('/criar-conta')
    await submit({ name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para criar a conta. Confira os dados e tente de novo.',
    )
    expect(screen.queryByText(/Something odd/)).toBeNull()
  })

  it('entra logo depois do cadastro e volta para onde estava', async () => {
    const logins: unknown[] = []
    server.use(
      http.post(`${API_URL}/auth/login`, async ({ request }) => {
        logins.push(await request.json())
        return HttpResponse.json(mockTokens())
      }),
    )
    const { router } = await renderRoute('/criar-conta?volta=%2Fcarrinho')
    await submit({ name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' })
    await waitFor(() => expect(router.state.location.pathname).toBe('/carrinho'))
    expect(logins).toEqual([{ email: 'ana@exemplo.com', password: 'segredo123' }])
  })
})
