import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { errorBody } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { API_URL } from '@/shared/api/client'
import { renderRoute } from '@/test/render'

describe('Catálogo', () => {
  it('mostra os 12 produtos da primeira página', async () => {
    await renderRoute('/')
    expect(await screen.findAllByRole('article')).toHaveLength(12)
    expect(screen.getByRole('heading', { name: 'Catálogo', level: 1 })).toBeInTheDocument()
  })

  it('oferece só as ordenações aceitas, com rótulo visível', async () => {
    await renderRoute('/')
    const select = await screen.findByLabelText('Ordenar por')
    const options = Array.from(select.querySelectorAll('option')).map((o) => o.textContent)
    expect(options).toEqual(['Mais novos', 'Menor preço', 'Maior preço', 'Nome, de A a Z'])
  })

  it('troca a ordenação na URL e volta à primeira página', async () => {
    const user = userEvent.setup()
    const { router } = await renderRoute('/?page=2')
    await screen.findAllByRole('article')
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'Menor preço')
    await waitFor(() => expect(router.state.location.search).toEqual({ sort: 'menor-preco' }))
  })

  it('não mostra esqueleto quando a resposta é rápida', async () => {
    await renderRoute('/')
    await screen.findAllByRole('article')
    expect(screen.queryAllByTestId('card-esqueleto')).toHaveLength(0)
  })

  it('mostra seis cards de esqueleto quando a resposta demora', async () => {
    server.use(
      http.get(`${API_URL}/products`, async () => {
        await delay(800)
        return HttpResponse.json({
          content: [],
          page: 0,
          size: 12,
          totalElements: 0,
          totalPages: 0,
        })
      }),
    )
    await renderRoute('/')
    expect(await screen.findAllByTestId('card-esqueleto', {}, { timeout: 700 })).toHaveLength(6)
  })

  it('mostra o erro com Tentar de novo cheio depois de duas falhas', async () => {
    server.use(http.get(`${API_URL}/products`, () => errorBody(503, 'Service unavailable')))
    await renderRoute('/')
    expect(
      await screen.findByText('Os produtos não carregaram', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' }).className).toContain('bg-accent')
  })

  it('avisa quando ainda não há produtos', async () => {
    server.use(
      http.get(`${API_URL}/products`, () =>
        HttpResponse.json({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 }),
      ),
    )
    await renderRoute('/')
    expect(await screen.findByText('Nenhum produto ainda')).toBeInTheDocument()
  })

  it('mantém os cards anteriores esmaecidos ao trocar de página', async () => {
    const user = userEvent.setup()
    await renderRoute('/')
    await screen.findAllByRole('article')
    server.use(
      http.get(`${API_URL}/products`, async () => {
        await delay(500)
        return HttpResponse.json({
          content: [],
          page: 1,
          size: 12,
          totalElements: 30,
          totalPages: 3,
        })
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Próxima' }))
    const grid = await screen.findByTestId('grade-produtos')
    await waitFor(() => expect(grid).toHaveAttribute('aria-busy', 'true'))
    expect(screen.getAllByRole('article')).toHaveLength(12)
  })
})

describe('Endereço do catálogo', () => {
  it('parâmetros inválidos voltam ao padrão', async () => {
    const { router } = await renderRoute('/?page=abc&sort=xyz')
    expect(await screen.findAllByRole('button', { name: /^Adicionar ao carrinho: / })).toHaveLength(
      12,
    )
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('novos')
    await waitFor(() => expect(router.state.location.href).toBe('/'))
  })

  it('página além da última volta para a última', async () => {
    const { router } = await renderRoute('/?page=999')
    expect(
      (await screen.findAllByRole('button', { name: /^Adicionar ao carrinho: / })).length,
    ).toBeGreaterThan(0)
    expect(screen.queryByText('Nenhum produto ainda')).not.toBeInTheDocument()
    expect(router.state.location.search.page ?? 1).toBeLessThan(999)
    expect(router.history.length).toBe(1)
  })
})
