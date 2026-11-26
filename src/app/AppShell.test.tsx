import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { API_URL, api } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }

afterEach(async () => {
  server.use(http.get(`${API_URL}/ping`, () => HttpResponse.json({})))
  await api.get('/ping')
})

describe('topo no computador', () => {
  it('mostra a marca, os links do cliente e o botão de tema', async () => {
    await renderRoute('/', { session: customer })
    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('link', { name: 'OrderFlow' })).toBeInTheDocument()
    const nav = within(banner).getByRole('navigation', { name: 'Loja' })
    for (const name of ['Catálogo', 'Pedidos', 'Conta']) {
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument()
    }
    expect(within(banner).getByRole('button', { name: /^Tema/ })).toBeInTheDocument()
  })

  it('mostra Entrar para quem não entrou', async () => {
    await renderRoute('/')
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Entrar' })).toBeVisible()
  })
})

describe('topo no celular', () => {
  it('troca os links soltos pelo Menu', async () => {
    await renderRoute('/', { session: customer, width: 360 })
    const banner = screen.getByRole('banner')
    expect(within(banner).getByRole('button', { name: 'Menu' })).toBeInTheDocument()
    expect(within(banner).queryByRole('link', { name: 'Pedidos' })).toBeNull()
  })

  it('abre o Menu com os destinos e o tema, e fecha com Esc', async () => {
    const user = userEvent.setup()
    await renderRoute('/', { session: customer, width: 360 })
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')
    for (const name of ['Catálogo', 'Meus pedidos', 'Conta']) {
      expect(within(dialog).getByRole('link', { name })).toBeInTheDocument()
    }
    const theme = within(dialog).getByRole('group', { name: 'Tema' })
    for (const name of ['Sistema', 'Claro', 'Escuro']) {
      expect(within(theme).getByRole('button', { name })).toBeInTheDocument()
    }
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('aplica o tema escolhido no Menu', async () => {
    const user = userEvent.setup()
    await renderRoute('/', { width: 360 })
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(await screen.findByRole('button', { name: 'Escuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Escuro' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('sessão no topo', () => {
  it('mostra Sair para o cliente no topo', async () => {
    await renderRoute('/', { session: customer })
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' })).toBeVisible()
  })

  it('mostra Sair dentro do Menu no celular', async () => {
    const user = userEvent.setup()
    await renderRoute('/', { session: customer, width: 360 })
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    expect(
      await within(await screen.findByRole('dialog')).findByRole('button', { name: 'Sair' }),
    ).toBeVisible()
  })

  it('Sair leva ao catálogo e confirma', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/conta', { session: customer })
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByText('Você saiu da conta')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Entrar' })).toBeVisible()
  })

  it('troca Sair por Entrar quando outra aba sai', async () => {
    await renderRoute('/', { session: customer })
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'orderflow.refresh', newValue: null }),
      )
    })
    expect(
      await within(screen.getByRole('banner')).findByRole('link', { name: 'Entrar' }),
    ).toBeVisible()
  })

  it('não mostra Pedidos nem Carrinho para o admin', async () => {
    await renderRoute('/', { session: { userId: 'admin-1', role: 'ADMIN' } })
    const banner = screen.getByRole('banner')
    expect(within(banner).queryByRole('link', { name: 'Pedidos' })).toBeNull()
    expect(within(banner).queryByRole('link', { name: /Carrinho/ })).toBeNull()
  })
})

describe('faixa de conexão', () => {
  it('aparece quando o servidor não responde', async () => {
    await renderRoute('/')
    server.use(http.get(`${API_URL}/cart`, () => HttpResponse.error()))
    await api.get('/cart').catch(() => undefined)
    expect(
      await screen.findByText('Sem conexão com o servidor. A página tenta de novo sozinha.'),
    ).toBeInTheDocument()
  })
})

describe('página não encontrada', () => {
  it('mostra o aviso e o caminho para o catálogo', async () => {
    await renderRoute('/nao-existe')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
    expect(
      screen.getByText('O endereço pode estar errado, ou o que você procura não existe mais.'),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir para o catálogo' })).toHaveAttribute('href', '/')
  })
})
