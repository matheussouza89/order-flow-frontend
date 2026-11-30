import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { products } from '@/mocks/data/products'
import { renderRoute } from '@/test/render'

const mouse = products[0]!

describe('Detalhe do produto', () => {
  it('mostra quadro, nome, preço, descrição inteira e quantidade', async () => {
    await renderRoute(`/produtos/${mouse.id}`)
    expect(await screen.findByRole('heading', { name: mouse.name, level: 1 })).toBeVisible()
    expect(screen.getByTestId('quadro')).toHaveTextContent('Mouse')
    expect(screen.getByText('R$ 279,90')).toBeInTheDocument()
    expect(screen.getByText(mouse.description!)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Quantidade' })).toHaveTextContent('1')
  })

  it('mostra Página não encontrada para produto que não existe', async () => {
    await renderRoute('/produtos/00000000-0000-4000-8000-999999999999')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  })
})
