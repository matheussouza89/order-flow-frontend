import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { signIn, signOut } from '@/features/auth'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { fakeTokens } from '@/test/jwt'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }

describe('troca de conta na mesma aba', () => {
  it('não mostra o carrinho da conta anterior', async () => {
    db.cart = [{ productId: products[1]!.id, quantity: 3 }]
    await renderRoute('/', { session: customer })
    const banner = screen.getByRole('banner')
    expect(await within(banner).findByRole('link', { name: 'Carrinho, 3 itens' })).toBeVisible()
    db.cart = []
    await act(async () => {
      await signOut()
      signIn(fakeTokens({ sub: 'cliente-2' }))
    })
    expect(await within(banner).findByRole('link', { name: 'Carrinho, 0 itens' })).toBeVisible()
  })
})

describe('erro ao carregar a tela', () => {
  it('Tentar de novo volta a carregar o pedido quando o serviço volta', async () => {
    const order = createOrder([{ productId: products[1]!.id, quantity: 1 }], 'CONFIRMED')
    let down = true
    server.use(
      http.get(`${API_URL}/orders/:id`, () =>
        down ? errorBody(503, 'Service unavailable') : HttpResponse.json(order),
      ),
    )
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(await screen.findByText('Não deu para carregar o pedido')).toBeVisible()
    down = false
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(
      await screen.findByRole('heading', { name: `Pedido ${order.id.slice(0, 8)}` }),
    ).toBeVisible()
  })

  it('mostra o esqueleto e o topo enquanto o pedido carrega devagar', async () => {
    const order = createOrder([{ productId: products[1]!.id, quantity: 1 }], 'CONFIRMED')
    server.use(
      http.get(`${API_URL}/orders/:id`, async () => {
        await delay(2000)
        return HttpResponse.json(order)
      }),
    )
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(await screen.findByTestId('tela-carregando', {}, { timeout: 1000 })).toBeVisible()
    expect(screen.getByRole('banner')).toBeVisible()
  })
})

describe('sessão encerrada em outra aba', () => {
  it('tira a pessoa da tela protegida e leva a Entrar', async () => {
    const { router } = await renderRoute('/conta', { session: customer })
    await screen.findByLabelText('Nome')
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'orderflow.refresh', newValue: null }),
      )
    })
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(router.state.location.search).toMatchObject({ motivo: 'sessao' })
  })

  it('deixa a pessoa no catálogo, que é público', async () => {
    const { router } = await renderRoute('/', { session: customer })
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'orderflow.refresh', newValue: null }),
      )
    })
    expect(
      await within(screen.getByRole('banner')).findByRole('link', { name: 'Entrar' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
  })
})
