import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { db } from '@/mocks/db'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }

function captureWrites(method: 'POST' | 'PUT') {
  const writes: unknown[] = []
  server.events.on('request:start', async ({ request }) => {
    if (request.method === method && new URL(request.url).pathname.startsWith('/products')) {
      writes.push(await request.clone().json())
    }
  })
  return writes
}

async function openNew() {
  const user = userEvent.setup()
  const rendered = await renderRoute('/admin/produtos/novo', { session: admin })
  await screen.findByRole('heading', { name: 'Novo produto' })
  return { user, ...rendered }
}

async function openEdit() {
  const product = db.products[0]!
  const user = userEvent.setup()
  const rendered = await renderRoute(`/admin/produtos/${product.id}`, { session: admin })
  await screen.findByRole('heading', { name: 'Editar produto' })
  return { user, product, ...rendered }
}

afterEach(() => {
  server.events.removeAllListeners()
})

describe('Novo produto', () => {
  it('enviar vazio mostra os erros juntos, sem chamar a API', async () => {
    const writes = captureWrites('POST')
    const { user } = await openNew()
    await user.click(screen.getByRole('button', { name: 'Salvar produto' }))
    expect(await screen.findByText('Informe o nome do produto.')).toBeInTheDocument()
    expect(screen.getByText('Informe o preço.')).toBeInTheDocument()
    expect(writes).toHaveLength(0)
  })

  it('o contador acompanha a descrição', async () => {
    const { user } = await openNew()
    expect(screen.getByText('0 de 1000')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Descrição'), 'Abc')
    expect(screen.getByText('3 de 1000')).toBeInTheDocument()
  })

  it('envio válido apara os textos, confirma e volta à lista', async () => {
    const writes = captureWrites('POST')
    const { user, router } = await openNew()
    await user.type(screen.getByLabelText('Nome'), '  Cadeira gamer  ')
    await user.type(screen.getByLabelText('Descrição'), '  Encosto reclinável.  ')
    await user.type(screen.getByLabelText('Preço'), '1.299,90')
    await user.click(screen.getByRole('button', { name: 'Salvar produto' }))
    expect(await screen.findByText('Produto salvo')).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
    expect(writes).toEqual([
      { name: 'Cadeira gamer', description: 'Encosto reclinável.', price: 1299.9 },
    ])
  })

  it('clique duplo em Salvar produto faz um envio só', async () => {
    const writes = captureWrites('POST')
    const { user, router } = await openNew()
    await user.type(screen.getByLabelText('Nome'), 'Cadeira gamer')
    await user.type(screen.getByLabelText('Preço'), '10')
    await user.dblClick(screen.getByRole('button', { name: 'Salvar produto' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
    expect(writes).toHaveLength(1)
  })

  it('com clique duplo, o botão fica em envio até a resposta', async () => {
    server.use(
      http.post(`${API_URL}/products`, async () => {
        await delay(600)
      }),
    )
    const { user, router } = await openNew()
    await user.type(screen.getByLabelText('Nome'), 'Luminária')
    await user.type(screen.getByLabelText('Preço'), '89,90')
    await user.dblClick(screen.getByRole('button', { name: 'Salvar produto' }))
    expect(screen.getByRole('button', { name: 'Salvar produto' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
  })

  it('erro do servidor aparece no campo, em português', async () => {
    server.use(
      http.post(`${API_URL}/products`, () =>
        errorBody(400, 'name: Product name cannot exceed 150 characters', {
          name: 'Product name cannot exceed 150 characters',
        }),
      ),
    )
    const { user } = await openNew()
    await user.type(screen.getByLabelText('Nome'), 'Cadeira gamer')
    await user.type(screen.getByLabelText('Preço'), '10')
    await user.click(screen.getByRole('button', { name: 'Salvar produto' }))
    expect(await screen.findByText('Use até 150 caracteres.')).toBeInTheDocument()
  })
})

describe('Editar produto', () => {
  it('abre preenchido, salva os três campos e oferece excluir', async () => {
    const writes = captureWrites('PUT')
    const { user, product, router } = await openEdit()
    expect(screen.getByLabelText('Nome')).toHaveValue(product.name)
    expect(screen.getByLabelText('Preço')).toHaveValue('279,90')
    expect(screen.getByRole('button', { name: 'Excluir produto' })).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Preço'))
    await user.type(screen.getByLabelText('Preço'), '299,90')
    await user.click(screen.getByRole('button', { name: 'Salvar produto' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
    expect(writes).toEqual([{ name: product.name, description: product.description, price: 299.9 }])
  })

  it('produto excluído em outra aba avisa e oferece voltar', async () => {
    const { user, product } = await openEdit()
    db.products = db.products.filter((item) => item.id !== product.id)
    await user.click(screen.getByRole('button', { name: 'Salvar produto' }))
    expect(
      await screen.findByText(
        'Este produto foi excluído em outra aba. As alterações não foram salvas.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar à lista' })).toHaveAttribute(
      'href',
      '/admin/produtos',
    )
  })

  it('com alterações, sair pela barra lateral pede confirmação', async () => {
    const { user, router } = await openEdit()
    await user.type(screen.getByLabelText('Nome'), ' novo')
    const nav = screen.getByRole('navigation', { name: 'Backoffice' })
    await user.click(within(nav).getByRole('link', { name: 'Produtos' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Sair sem salvar?' })
    expect(within(dialog).getByText('As alterações neste produto se perdem.')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Continuar editando' })).toHaveFocus(),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Sair sem salvar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
  })

  it('com alterações, Descartar pede confirmação e Continuar editando fica', async () => {
    const { user, router, product } = await openEdit()
    await user.type(screen.getByLabelText('Nome'), ' novo')
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Sair sem salvar?' })
    await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(router.state.location.pathname).toBe(`/admin/produtos/${product.id}`)
  })

  it('sem alterações, Descartar sai sem diálogo', async () => {
    const { user, router } = await openEdit()
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/produtos'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('id inexistente mostra Página não encontrada', async () => {
    await renderRoute('/admin/produtos/00000000-0000-4000-8000-000000000000', { session: admin })
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  })
})
