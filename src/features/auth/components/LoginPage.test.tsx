import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'
import { getSession } from '../session'

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('Entrar na demonstração', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('com os mocks, mostra as contas de demonstração', async () => {
    vi.stubEnv('VITE_MOCKS', 'true')
    await renderRoute('/entrar')
    const note = await screen.findByText(/Demonstração com dados de exemplo/)
    expect(note).toHaveTextContent('admin@exemplo.com')
  })

  it('com a API de verdade, não mostra', async () => {
    vi.stubEnv('VITE_MOCKS', 'false')
    await renderRoute('/entrar')
    await screen.findByRole('heading', { name: 'Entrar' })
    expect(screen.queryByText(/Demonstração com dados de exemplo/)).toBeNull()
  })
})

describe('Entrar', () => {
  it('entra e volta para onde a pessoa estava', async () => {
    const { router } = await renderRoute('/entrar?volta=%2Fcarrinho')
    await fillAndSubmit('ana@exemplo.com', 'segredo123')
    await waitFor(() => expect(router.state.location.pathname).toBe('/carrinho'))
    expect(getSession()).toEqual({ userId: 'cliente-1', role: 'USER' })
  })

  it('mostra um aviso só quando e-mail ou senha não conferem', async () => {
    await renderRoute('/entrar')
    await fillAndSubmit('ana@exemplo.com', 'senha-errada')
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha não conferem.')
    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Senha')).not.toHaveAttribute('aria-invalid')
  })

  it('explica o que acontece com o produto quando vem do carrinho', async () => {
    await renderRoute('/entrar?motivo=carrinho')
    expect(
      await screen.findByText(
        'Entre para adicionar o produto ao carrinho. Ele entra assim que você entrar.',
      ),
    ).toBeInTheDocument()
  })

  it('avisa que a sessão terminou', async () => {
    await renderRoute('/entrar?motivo=sessao')
    expect(
      await screen.findByText('Sua sessão terminou. Entre de novo para continuar de onde parou.'),
    ).toBeInTheDocument()
  })

  it('leva volta e motivo para Criar conta', async () => {
    await renderRoute('/entrar?volta=%2Fcarrinho&motivo=carrinho')
    const main = screen.getByRole('main')
    const link = await within(main).findByRole('link', { name: 'Criar conta' })
    expect(link.getAttribute('href')).toBe('/criar-conta?volta=%2Fcarrinho&motivo=carrinho')
  })

  it('desativa Entrar durante o envio', async () => {
    server.use(
      http.post(`${API_URL}/auth/login`, async () => {
        await delay(300)
        return errorBody(401, 'Invalid credentials')
      }),
    )
    await renderRoute('/entrar')
    await fillAndSubmit('ana@exemplo.com', 'segredo123')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled()
  })

  it('avisa quando o serviço de contas não responde', async () => {
    server.use(http.post(`${API_URL}/auth/login`, () => errorBody(503, 'Service unavailable')))
    await renderRoute('/entrar')
    await fillAndSubmit('ana@exemplo.com', 'segredo123')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O serviço de contas não respondeu. Tente de novo em instantes.',
    )
  })
})
