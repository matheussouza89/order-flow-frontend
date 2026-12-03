import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL, api } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin', role: 'ADMIN' as const }
const customer = { userId: 'cliente-1', role: 'USER' as const }

describe('acesso ao backoffice', () => {
  it('o cliente vê que a área é só para administradores', async () => {
    const { router } = await renderRoute('/admin', { session: customer })
    await waitFor(() => expect(router.state.location.pathname).toBe('/sem-acesso'))
    expect(
      await screen.findByRole('heading', { name: 'Esta área é só para administradores' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Você entrou com uma conta de cliente. O backoffice só abre para contas de administrador.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar à loja' })).toHaveAttribute('href', '/')
  })

  it('o visitante vai a Entrar com o aviso e a volta guardada', async () => {
    const { router } = await renderRoute('/admin/vendas')
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(router.state.location.search).toEqual({ motivo: 'admin', volta: '/admin/vendas' })
    expect(
      await screen.findByText('Entre com uma conta de administrador para abrir o backoffice.'),
    ).toBeInTheDocument()
  })

  it('o admin que entra pela tela Entrar vai ao backoffice', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/entrar')
    await user.type(screen.getByLabelText('E-mail'), 'admin@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'))
  })

  it('o admin no carrinho vai ao backoffice', async () => {
    const { router } = await renderRoute('/carrinho', { session: admin })
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'))
  })

  it('na loja, o topo mostra ao admin o caminho do backoffice', async () => {
    await renderRoute('/', { session: admin })
    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('link', { name: 'Backoffice' })).toHaveAttribute(
      'href',
      '/admin',
    )
  })

  it('no celular, o Menu da loja mostra ao admin o caminho do backoffice', async () => {
    const user = userEvent.setup()
    await renderRoute('/', { session: admin, width: 360 })
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('link', { name: 'Backoffice' })).toHaveAttribute(
      'href',
      '/admin',
    )
  })

  it('a sessão que acaba no backoffice leva a Entrar com a volta', async () => {
    server.use(
      http.get(`${API_URL}/orders`, () => errorBody(401)),
      http.post(`${API_URL}/auth/refresh`, () => errorBody(401, 'Invalid refresh token')),
    )
    const { router } = await renderRoute('/admin/produtos', { session: admin })
    await api.get('/orders').catch(() => undefined)
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(router.state.location.search).toEqual({ motivo: 'sessao', volta: '/admin/produtos' })
  })
})
