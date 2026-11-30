import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }
const keyboard = products[1]!

describe('finalizar incerto, depois de tentar de novo', () => {
  it('abre o pedido que o servidor terminou de criar, em vez de dizer que nada foi criado', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    let calls = 0
    server.use(
      http.post(`${API_URL}/cart/checkout`, () => {
        calls += 1
        return calls === 1 ? errorBody(504) : errorBody(404, 'Could not find: cliente-1')
      }),
    )
    const user = userEvent.setup()
    const { router } = await renderRoute('/carrinho', { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Finalizar compra' }))
    await screen.findByRole('button', { name: 'Tentar de novo' })
    db.cart = []
    const order = createOrder([{ productId: keyboard.id, quantity: 1 }])
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/pedidos/${order.id}`))
    expect(screen.queryByText(/Nada foi criado/)).toBeNull()
  })

  it('mantém a trava ao sair do carrinho e voltar, e bloqueia adicionar', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    server.use(http.post(`${API_URL}/cart/checkout`, () => errorBody(504)))
    const user = userEvent.setup()
    await renderRoute('/carrinho', { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Finalizar compra' }))
    await screen.findByRole('button', { name: 'Tentar de novo' })

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Catálogo' }))
    const add = await screen.findByRole('button', {
      name: `Adicionar ao carrinho: ${products[0]!.name}`,
    })
    expect(add).toBeDisabled()

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: /^Carrinho, / }))
    const list = await screen.findByRole('list', { name: 'Itens do carrinho' })
    expect(within(list).getByRole('button', { name: 'Aumentar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
})
