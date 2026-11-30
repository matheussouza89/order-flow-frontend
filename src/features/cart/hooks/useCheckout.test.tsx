import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }
const keyboard = products[1]!
const mouse = products[0]!

async function openCartAndFinalize() {
  const user = userEvent.setup()
  const rendered = await renderRoute('/carrinho', { session: customer })
  await user.click(await screen.findByRole('button', { name: 'Finalizar compra' }))
  return { ...rendered, user }
}

describe('finalizar compra', () => {
  it('salva a cópia de preços e abre a revisão do pedido', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    const { router } = await openCartAndFinalize()
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/pedidos\//))
    const orderId = router.state.location.pathname.split('/').at(-1)!
    expect(JSON.parse(localStorage.getItem(`orderflow.price-snapshot.${orderId}`)!)).toMatchObject({
      total: 489.9,
      prices: { [keyboard.id]: 489.9 },
    })
  })

  it('tira os itens que saíram do catálogo e espera o cliente finalizar de novo', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    const ghostA = '11111111-1111-4111-8111-111111111111'
    const ghostB = '22222222-2222-4222-8222-222222222222'
    const deleted: string[] = []
    let checkouts = 0
    server.use(
      http.post(`${API_URL}/cart/checkout`, () => {
        checkouts += 1
        return errorBody(
          409,
          `Cart contains products that are no longer available: ${ghostA}, ${ghostB}`,
        )
      }),
      http.delete(`${API_URL}/cart/items/:id`, ({ params }) => {
        deleted.push(String(params.id))
        return HttpResponse.json({ id: 'c', items: [], total: 0 })
      }),
    )
    await openCartAndFinalize()
    expect(
      await screen.findByText(
        '2 itens saíram do catálogo e foram tirados do carrinho. Confira e finalize de novo.',
      ),
    ).toBeInTheDocument()
    expect(deleted).toEqual([ghostA, ghostB])
    expect(checkouts).toBe(1)
  })

  it('com 504, trava o carrinho e oferece Tentar de novo', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    server.use(http.post(`${API_URL}/cart/checkout`, () => errorBody(504)))
    await openCartAndFinalize()
    expect(
      await screen.findByText(
        'Não sabemos se o pedido foi criado. Tente de novo sem mudar o carrinho: se ele já existe, você recebe o mesmo pedido.',
      ),
    ).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Itens do carrinho' })
    expect(within(list).getByRole('button', { name: 'Aumentar' })).toBeDisabled()
    expect(within(list).getByRole('button', { name: 'Remover' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  it('com 504 e o carrinho já apagado, abre o pedido pendente mais novo', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    let order = createOrder(
      [{ productId: mouse.id, quantity: 1 }],
      'CONFIRMED',
      '2026-01-01T00:00:00Z',
    )
    server.use(
      http.post(`${API_URL}/cart/checkout`, () => {
        db.cart = []
        order = createOrder([{ productId: keyboard.id, quantity: 1 }])
        return errorBody(504)
      }),
    )
    const { router } = await openCartAndFinalize()
    await waitFor(() => expect(router.state.location.pathname).toBe(`/pedidos/${order.id}`))
  })

  it('com 503 do catálogo, não trava e diz que nada foi criado', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    server.use(
      http.post(`${API_URL}/cart/checkout`, () => errorBody(503, 'Service unavailable: catalog')),
    )
    await openCartAndFinalize()
    expect(
      await screen.findByText('O catálogo não respondeu. Nada foi criado. Tente de novo.'),
    ).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Itens do carrinho' })
    expect(within(list).getByRole('button', { name: 'Aumentar' })).toBeEnabled()
  })

  it('não envia duas vezes com clique duplo', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    let checkouts = 0
    server.use(
      http.post(`${API_URL}/cart/checkout`, async () => {
        checkouts += 1
        await delay(200)
        return errorBody(503, 'Service unavailable: catalog')
      }),
    )
    const user = userEvent.setup()
    await renderRoute('/carrinho', { session: customer })
    await user.dblClick(await screen.findByRole('button', { name: 'Finalizar compra' }))
    await screen.findByText('O catálogo não respondeu. Nada foi criado. Tente de novo.')
    expect(checkouts).toBe(1)
  })
})
