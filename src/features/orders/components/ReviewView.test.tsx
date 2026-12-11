import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder, db, updateOrderStatus } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }
const monitor = products[2]!
const mousepad = products[4]!

function pendingOrder() {
  return createOrder([
    { productId: monitor.id, quantity: 1, unitPrice: 1599 },
    { productId: mousepad.id, quantity: 2 },
  ])
}

describe('Revisão do pedido', () => {
  it('mostra o pedido pendente com o total congelado e o aviso de que nada foi cobrado', async () => {
    const order = pendingOrder()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    expect(await screen.findByRole('heading', { name: 'Revise e confirme' })).toBeVisible()
    expect(screen.getByText(`Pedido ${order.id.slice(0, 8)}`)).toBeInTheDocument()
    expect(screen.getByText('Pendente')).toBeInTheDocument()
    expect(screen.getByTestId('total-pedido')).toHaveTextContent('R$ 1.778,80')
    expect(
      screen.getByText('Nada foi cobrado ainda. A cobrança começa quando você confirma.'),
    ).toBeInTheDocument()
  })

  it('avisa a mudança de preço com o valor antigo riscado', async () => {
    const order = pendingOrder()
    localStorage.setItem(
      `orderflow.price-snapshot.${order.id}`,
      JSON.stringify({
        savedAt: Date.now(),
        total: 1828.8,
        prices: { [monitor.id]: 1649, [mousepad.id]: 89.9 },
      }),
    )
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    const note = await screen.findByRole('status', { name: '' })
    expect(note).toHaveTextContent(
      'O preço de Monitor 27" 165 Hz baixou de R$ 1.649,00 para R$ 1.599,00 desde que o item entrou no carrinho. O total abaixo já usa o preço novo.',
    )
    expect(note).toHaveTextContent('O total passou de R$ 1.828,80 para R$ 1.778,80.')
    expect(screen.getAllByText('R$ 1.649,00').some((el) => el.tagName === 'S')).toBe(true)
  })

  it('no celular, o preço antigo riscado fica junto do preço unitário', async () => {
    const order = pendingOrder()
    localStorage.setItem(
      `orderflow.price-snapshot.${order.id}`,
      JSON.stringify({
        savedAt: Date.now(),
        total: 1828.8,
        prices: { [monitor.id]: 1649, [mousepad.id]: 89.9 },
      }),
    )
    await renderRoute(`/pedidos/${order.id}`, { session: customer, width: 360 })
    const items = await screen.findByRole('list', { name: 'Itens do pedido' })
    const was = within(items).getByText('R$ 1.649,00')
    expect(was.tagName).toBe('S')
    expect(was.parentElement).toHaveTextContent('1 × R$ 1.649,00 R$ 1.599,00')
  })

  it('não avisa nada sem cópia de preços', async () => {
    const order = pendingOrder()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await screen.findByRole('heading', { name: 'Revise e confirme' })
    expect(screen.queryByText(/desde que o item entrou no carrinho/)).toBeNull()
  })

  it('tem Confirmar compra como único botão cheio', async () => {
    const order = pendingOrder()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await screen.findByRole('heading', { name: 'Revise e confirme' })
    const filled = screen
      .getAllByRole('button')
      .filter((button) => button.className.includes('bg-accent'))
    expect(filled.map((button) => button.textContent)).toEqual(['Confirmar compra'])
  })

  it('avisa quando a confirmação não chegou e o pedido continua pendente', async () => {
    const order = pendingOrder()
    server.use(http.post(`${API_URL}/orders/:id/confirm`, () => errorBody(504)))
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Confirmar compra' }))
    expect(
      await screen.findByText(
        'A confirmação não chegou. Conferimos: o pedido continua pendente, e nada foi cobrado. Você pode confirmar de novo.',
      ),
    ).toBeInTheDocument()
  })

  it('passa ao pedido quando a resposta demorou mas a confirmação chegou', async () => {
    const order = pendingOrder()
    server.use(
      http.post(`${API_URL}/orders/:id/confirm`, () => {
        updateOrderStatus(order.id, 'CONFIRMED')
        return errorBody(504)
      }),
    )
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Confirmar compra' }))
    expect(
      await screen.findByText(
        'A resposta demorou, mas o pedido foi confirmado. O pagamento já está sendo processado.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Revise e confirme' })).toBeNull()
  })

  it('cancela e confirma com toast', async () => {
    const order = pendingOrder()
    const user = userEvent.setup()
    await renderRoute(`/pedidos/${order.id}`, { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    expect(await screen.findByText('Pedido cancelado')).toBeInTheDocument()
    await waitFor(() => expect(db.orders[0]?.status).toBe('CANCELLED'))
  })

  it('no celular, prende total e Confirmar compra no rodapé e deixa Cancelar no fim', async () => {
    const order = pendingOrder()
    await renderRoute(`/pedidos/${order.id}`, { session: customer, width: 360 })
    const bar = await screen.findByTestId('barra-confirmar')
    expect(bar).toHaveAttribute('data-fixed', 'true')
    expect(within(bar).getByRole('button', { name: 'Confirmar compra' })).toBeInTheDocument()
    expect(within(bar).queryByRole('button', { name: 'Cancelar pedido' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument()
  })
})
