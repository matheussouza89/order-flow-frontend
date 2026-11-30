import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { createOrder } from '@/mocks/db'
import { renderRoute } from '@/test/render'

const customer = { userId: 'cliente-1', role: 'USER' as const }
const monitor = products[2]!
const mousepad = products[4]!

describe('Meus pedidos', () => {
  it('mostra código, data, itens resumidos, status e total, com a linha como link', async () => {
    const order = createOrder(
      [
        { productId: monitor.id, quantity: 1 },
        { productId: mousepad.id, quantity: 2 },
      ],
      'PENDING',
      '2026-11-20T13:14:00Z',
    )
    await renderRoute('/pedidos', { session: customer })
    const link = await screen.findByRole('link', { name: new RegExp(order.id.slice(0, 8)) })
    expect(link).toHaveAttribute('href', `/pedidos/${order.id}`)
    const row = link.closest('tr')!
    expect(within(row).getByText('20/11, 10:14')).toBeInTheDocument()
    expect(within(row).getByText(`${monitor.name} e mais 1 item`)).toBeInTheDocument()
    expect(within(row).getByText('Pendente')).toBeInTheDocument()
    expect(within(row).getByText('R$ 1.778,80')).toBeInTheDocument()
  })

  it('usa o plural quando há mais de um item além do primeiro', async () => {
    createOrder([
      { productId: monitor.id, quantity: 1 },
      { productId: mousepad.id, quantity: 1 },
      { productId: products[0]!.id, quantity: 1 },
    ])
    await renderRoute('/pedidos', { session: customer })
    expect(await screen.findByText(`${monitor.name} e mais 2 itens`)).toBeInTheDocument()
  })

  it('pagina de 10 em 10 com a página na URL', async () => {
    for (let index = 0; index < 12; index += 1) {
      createOrder([{ productId: monitor.id, quantity: 1 }])
    }
    const user = userEvent.setup()
    const { router } = await renderRoute('/pedidos', { session: customer })
    const pager = await screen.findByRole('navigation', { name: 'Páginas de pedidos' })
    const orderLink = { name: /^Pedido \w{8}$/ }
    expect(await screen.findAllByRole('link', orderLink)).toHaveLength(10)
    await user.click(within(pager).getByRole('button', { name: 'Próxima' }))
    await waitFor(() => expect(router.state.location.search).toEqual({ page: 2 }))
    await waitFor(() => expect(screen.getAllByRole('link', orderLink)).toHaveLength(2))
  })

  it('convida a ver o catálogo quando não há pedidos', async () => {
    await renderRoute('/pedidos', { session: customer })
    expect(await screen.findByText('Você ainda não fez nenhum pedido')).toBeInTheDocument()
    expect(
      screen.getByText('Os pedidos aparecem aqui assim que você finaliza uma compra.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toHaveAttribute('href', '/')
  })

  it('no celular, vira lista', async () => {
    createOrder([{ productId: monitor.id, quantity: 1 }])
    await renderRoute('/pedidos', { session: customer, width: 360 })
    const list = await screen.findByRole('list', { name: 'Pedidos' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.queryByRole('table')).toBeNull()
  })
})
