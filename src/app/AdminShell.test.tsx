import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin', role: 'ADMIN' as const }
const AREAS = ['Pedidos', 'Produtos', 'Vendas', 'Notificações']

describe('casca do backoffice no computador', () => {
  it('mostra a barra lateral com as quatro áreas, a loja, o tema e Sair', async () => {
    await renderRoute('/admin', { session: admin })
    const nav = await screen.findByRole('navigation', { name: 'Backoffice' })
    for (const name of AREAS) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument()
    }
    expect(within(nav).getByRole('link', { name: 'Pedidos' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('link', { name: 'Ver loja' })).toHaveAttribute('href', '/')
    expect(within(banner).getByRole('button', { name: /^Tema/ })).toBeInTheDocument()
    expect(within(banner).getByRole('button', { name: 'Sair' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Catálogo' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Pedidos' })).toBeInTheDocument()
  })

  it('Sair leva à loja e confirma', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/admin', { session: admin })
    await user.click(await screen.findByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText('Você saiu da conta')).toBeInTheDocument()
  })
})

describe('casca do backoffice abaixo de 1024px', () => {
  it('troca a barra lateral pelo Menu do topo, que fecha com Esc', async () => {
    const user = userEvent.setup()
    await renderRoute('/admin', { session: admin, width: 800 })
    const banner = screen.getByRole('banner')
    expect(within(banner).queryByRole('navigation', { name: 'Backoffice' })).toBeNull()
    await user.click(within(banner).getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')
    const nav = within(dialog).getByRole('navigation', { name: 'Backoffice' })
    for (const name of AREAS) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument()
    }
    expect(within(dialog).getByRole('link', { name: 'Ver loja' })).toBeInTheDocument()
    expect(within(dialog).getByRole('group', { name: 'Tema' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Sair' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
