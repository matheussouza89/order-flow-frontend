import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { db } from '@/mocks/db'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'
import { fakeTokens } from '@/test/jwt'

const customer = { userId: 'cliente-1', role: 'USER' as const }
const mouse = products[0]!
const keyboard = products[1]!
const headset = products[3]!

describe('Adicionar ao carrinho', () => {
  it('sem sessão, guarda a intenção e leva para Entrar', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute(`/produtos/${mouse.id}`)
    await user.click(await screen.findByRole('button', { name: 'Adicionar ao carrinho' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(router.state.location.search).toEqual({
      motivo: 'carrinho',
      volta: `/produtos/${mouse.id}`,
    })
    expect(JSON.parse(sessionStorage.getItem('orderflow.add-intent') ?? '{}')).toEqual({
      productId: mouse.id,
      quantity: 1,
      productName: mouse.name,
    })
  })

  it('com sessão, faz um POST só mesmo com clique duplo e confirma no detalhe', async () => {
    let posts = 0
    server.use(
      http.post(`${API_URL}/cart/items`, async () => {
        posts += 1
        await delay(100)
        db.cart = [{ productId: mouse.id, quantity: 1 }]
        return HttpResponse.json({ id: 'c', items: [], total: 0 })
      }),
    )
    const user = userEvent.setup()
    await renderRoute(`/produtos/${mouse.id}`, { session: customer })
    await user.dblClick(await screen.findByRole('button', { name: 'Adicionar ao carrinho' }))
    expect(await screen.findByText('Adicionado ao carrinho')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver carrinho' })).toHaveAttribute('href', '/carrinho')
    expect(posts).toBe(1)
  })

  it('no card, confirma com toast e Ver carrinho', async () => {
    const user = userEvent.setup()
    await renderRoute('/', { session: customer })
    await user.click(
      await screen.findByRole('button', { name: `Adicionar ao carrinho: ${mouse.name}` }),
    )
    expect(await screen.findByText(`${mouse.name} adicionado ao carrinho`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver carrinho' })).toBeInTheDocument()
  })

  it('depois de um 504 que já tinha adicionado, confirma em vez de falhar', async () => {
    server.use(
      http.post(`${API_URL}/cart/items`, async ({ request }) => {
        const body = (await request.json()) as { productId: string; quantity: number }
        db.cart.push({ productId: body.productId, quantity: body.quantity })
        return HttpResponse.json({ message: 'Gateway Timeout' }, { status: 504 })
      }),
    )
    const user = userEvent.setup()
    await renderRoute('/', { session: customer })
    await user.click(
      await screen.findByRole('button', { name: `Adicionar ao carrinho: ${mouse.name}` }),
    )
    expect(await screen.findByText(`${mouse.name} adicionado ao carrinho`)).toBeInTheDocument()
    expect(screen.queryByText('Não deu para adicionar. Tente de novo.')).not.toBeInTheDocument()
  })

  it('depois de um 401 que já tinha gravado o item, confirma em vez de falhar', async () => {
    server.use(
      http.post(`${API_URL}/cart/items`, async ({ request }) => {
        const body = (await request.json()) as { productId: string; quantity: number }
        db.cart.push({ productId: body.productId, quantity: body.quantity })
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
      }),
      http.post(`${API_URL}/auth/refresh`, () =>
        HttpResponse.json(fakeTokens({ sub: customer.userId }, 'refresh-cliente-1')),
      ),
    )
    const user = userEvent.setup()
    await renderRoute('/', { session: customer })
    await user.click(
      await screen.findByRole('button', { name: `Adicionar ao carrinho: ${headset.name}` }),
    )
    expect(await screen.findByText(`${headset.name} adicionado ao carrinho`)).toBeInTheDocument()
    expect(screen.queryByText('Não deu para adicionar. Tente de novo.')).not.toBeInTheDocument()
  })

  it('depois de um 504 que não adicionou, diz que não deu', async () => {
    server.use(
      http.post(`${API_URL}/cart/items`, () =>
        HttpResponse.json({ message: 'Gateway Timeout' }, { status: 504 }),
      ),
    )
    const user = userEvent.setup()
    await renderRoute('/', { session: customer })
    await user.click(
      await screen.findByRole('button', { name: `Adicionar ao carrinho: ${mouse.name}` }),
    )
    expect(await screen.findByText('Não deu para adicionar. Tente de novo.')).toBeInTheDocument()
  })

  it('não aparece para o admin', async () => {
    await renderRoute('/', { session: { userId: 'admin', role: 'ADMIN' } })
    await screen.findAllByRole('article')
    expect(screen.queryByRole('button', { name: /ao carrinho/ })).toBeNull()
  })
})

describe('intenção depois do login', () => {
  it('avisa quando o item guardado não entra no carrinho', async () => {
    sessionStorage.setItem(
      'orderflow.add-intent',
      JSON.stringify({ productId: keyboard.id, quantity: 2, productName: keyboard.name }),
    )
    server.use(
      http.post(`${API_URL}/cart/items`, () =>
        HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
      ),
    )
    await renderRoute('/', { session: customer })
    expect(
      await screen.findByText(
        `Não deu para pôr ${keyboard.name} no carrinho. Tente de novo pelo catálogo.`,
      ),
    ).toBeInTheDocument()
  })

  it('avisa na página de volta quando o item guardado falha depois do login', async () => {
    sessionStorage.setItem(
      'orderflow.add-intent',
      JSON.stringify({ productId: keyboard.id, quantity: 1, productName: keyboard.name }),
    )
    server.use(
      http.post(`${API_URL}/cart/items`, () =>
        HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
      ),
    )
    const user = userEvent.setup()
    const { router } = await renderRoute(
      `/entrar?volta=${encodeURIComponent(`/produtos/${keyboard.id}`)}`,
    )
    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/produtos/${keyboard.id}`))
    expect(
      await screen.findByText(
        `Não deu para pôr ${keyboard.name} no carrinho. Tente de novo pelo catálogo.`,
      ),
    ).toBeInTheDocument()
  })

  it('adiciona o item guardado uma vez e confirma', async () => {
    sessionStorage.setItem(
      'orderflow.add-intent',
      JSON.stringify({ productId: keyboard.id, quantity: 2, productName: keyboard.name }),
    )
    let posts = 0
    server.use(
      http.post(`${API_URL}/cart/items`, async ({ request }) => {
        posts += 1
        expect(await request.json()).toEqual({ productId: keyboard.id, quantity: 2 })
        return HttpResponse.json({ id: 'c', items: [], total: 0 })
      }),
    )
    await renderRoute('/', { session: customer })
    expect(await screen.findByText(`${keyboard.name} adicionado ao carrinho`)).toBeInTheDocument()
    expect(posts).toBe(1)
  })
})

describe('Carrinho', () => {
  it('mostra cada linha com preço unitário, quantidade, subtotal e Remover', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    await renderRoute('/carrinho', { session: customer })
    const list = await screen.findByRole('list', { name: 'Itens do carrinho' })
    const line = within(list).getByRole('listitem')
    expect(within(line).getByText(keyboard.name)).toBeInTheDocument()
    expect(within(line).getByText('R$ 489,90 cada')).toBeInTheDocument()
    expect(within(line).getByRole('button', { name: 'Diminuir' })).toBeDisabled()
    expect(within(line).getByRole('button', { name: 'Remover' })).toBeInTheDocument()
  })

  it('muda a quantidade com PUT e mostra o total do servidor', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    const user = userEvent.setup()
    await renderRoute('/carrinho', { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Aumentar' }))
    expect(await screen.findByTestId('total-carrinho')).toHaveTextContent('R$ 979,80')
    expect(db.cart).toEqual([{ productId: keyboard.id, quantity: 2 }])
  })

  it('quantidade que não muda avisa e mostra o que ficou salvo', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    server.use(
      http.put(`${API_URL}/cart/items/:id`, () =>
        HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
      ),
    )
    const user = userEvent.setup()
    await renderRoute('/carrinho', { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Aumentar' }))
    expect(
      await screen.findByText(
        'Não deu para mudar o carrinho. Os itens abaixo são os que ficaram salvos.',
      ),
    ).toBeInTheDocument()
  })

  it('Remover que falha avisa', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    server.use(
      http.delete(`${API_URL}/cart/items/:id`, () =>
        HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
      ),
    )
    const user = userEvent.setup()
    await renderRoute('/carrinho', { session: customer })
    await user.click(await screen.findByRole('button', { name: 'Remover' }))
    expect(
      await screen.findByText(
        'Não deu para mudar o carrinho. Os itens abaixo são os que ficaram salvos.',
      ),
    ).toBeInTheDocument()
  })

  it('mostra o carrinho vazio com caminho para o catálogo', async () => {
    await renderRoute('/carrinho', { session: customer })
    expect(await screen.findByText('Seu carrinho está vazio')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toHaveAttribute('href', '/')
  })

  it('no celular, prende total e Finalizar compra no rodapé', async () => {
    db.cart = [{ productId: keyboard.id, quantity: 1 }]
    await renderRoute('/carrinho', { session: customer, width: 360 })
    const bar = await screen.findByTestId('barra-total')
    expect(bar).toHaveAttribute('data-fixed', 'true')
    expect(within(bar).getByRole('button', { name: 'Finalizar compra' })).toBeInTheDocument()
  })

  it('mostra no topo a soma das quantidades', async () => {
    db.cart = [
      { productId: keyboard.id, quantity: 1 },
      { productId: mouse.id, quantity: 2 },
    ]
    await renderRoute('/', { session: customer })
    expect(
      await within(screen.getByRole('banner')).findByRole('link', { name: 'Carrinho, 3 itens' }),
    ).toBeInTheDocument()
  })
})
