import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { db } from '@/mocks/db'
import { server } from '@/mocks/server'
import type { ProductResponse } from '@/shared/api/types'
import { renderRoute } from '@/test/render'

const admin = { userId: 'admin-1', role: 'ADMIN' as const }

function addProduct(): ProductResponse {
  const product: ProductResponse = {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    name: 'Cadeira de escritório',
    description: null,
    price: 1599,
    createdAt: '2027-01-01T12:00:00Z',
    updatedAt: '2026-11-19T20:40:00Z',
  }
  db.products.unshift(product)
  return product
}

async function rowOf(product: ProductResponse) {
  const link = await screen.findByRole('link', { name: `Editar: ${product.name}` })
  return link.closest('tr')!
}

afterEach(() => {
  server.events.removeAllListeners()
})

describe('Produtos do backoffice', () => {
  it('lista nome, preço e data de alteração, com Novo produto e Editar', async () => {
    const product = addProduct()
    await renderRoute('/admin/produtos', { session: admin })
    expect(await screen.findByRole('heading', { name: 'Produtos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Novo produto' })).toHaveAttribute(
      'href',
      '/admin/produtos/novo',
    )
    const row = await rowOf(product)
    expect(within(row).getByText(product.name)).toBeInTheDocument()
    expect(within(row).getByText('R$ 1.599,00')).toBeInTheDocument()
    expect(within(row).getByText('19/11, 17:40')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: `Editar: ${product.name}` })).toHaveAttribute(
      'href',
      `/admin/produtos/${product.id}`,
    )
  })

  it('Excluir abre o diálogo com o efeito e o foco em Manter produto', async () => {
    const product = addProduct()
    const user = userEvent.setup()
    await renderRoute('/admin/produtos', { session: admin })
    const row = await rowOf(product)
    await user.click(within(row).getByRole('button', { name: `Excluir: ${product.name}` }))
    const dialog = await screen.findByRole('alertdialog', { name: `Excluir ${product.name}?` })
    expect(
      within(dialog).getByText(
        'A exclusão é definitiva. O produto sai do catálogo e dos carrinhos de quem o tinha. Pedidos já feitos não mudam.',
      ),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Manter produto' })).toHaveFocus(),
    )
  })

  it('Excluir produto apaga, tira a linha e confirma', async () => {
    const product = addProduct()
    const deletes: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'DELETE') deletes.push(new URL(request.url).pathname)
    })
    const user = userEvent.setup()
    await renderRoute('/admin/produtos', { session: admin })
    const row = await rowOf(product)
    await user.click(within(row).getByRole('button', { name: `Excluir: ${product.name}` }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir produto' }))
    expect(await screen.findByText('Produto excluído')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: `Editar: ${product.name}` })).toBeNull(),
    )
    expect(deletes).toEqual([`/products/${product.id}`])
  })

  it('depois de excluir na linha, o foco vai para o título da página', async () => {
    const product = addProduct()
    const user = userEvent.setup()
    await renderRoute('/admin/produtos', { session: admin })
    const row = await rowOf(product)
    await user.click(within(row).getByRole('button', { name: `Excluir: ${product.name}` }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir produto' }))
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: `Editar: ${product.name}` })).toBeNull(),
    )
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Produtos' })).toHaveFocus(),
    )
  })

  it('Manter produto devolve o foco ao Excluir da linha', async () => {
    const product = addProduct()
    const user = userEvent.setup()
    await renderRoute('/admin/produtos', { session: admin })
    const row = await rowOf(product)
    const opener = within(row).getByRole('button', { name: `Excluir: ${product.name}` })
    await user.click(opener)
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Manter produto' }))
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('sem produtos, convida a criar o primeiro', async () => {
    db.products = []
    await renderRoute('/admin/produtos', { session: admin })
    expect(await screen.findByText('Nenhum produto ainda')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Novo produto' }).length).toBeGreaterThan(1)
  })
})

describe('Página além da última', () => {
  it('volta para a última página em vez de dizer que não há produtos', async () => {
    const { router } = await renderRoute('/admin/produtos?page=9', { session: admin })
    expect((await screen.findAllByRole('link', { name: /^Editar: / })).length).toBeGreaterThan(0)
    expect(router.state.location.search.page ?? 1).toBeLessThan(9)
    expect(router.history.length).toBe(1)
    expect(screen.queryByText('Nenhum produto ainda')).not.toBeInTheDocument()
  })
})
