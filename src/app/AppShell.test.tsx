import { screen, within } from '@testing-library/react'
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
