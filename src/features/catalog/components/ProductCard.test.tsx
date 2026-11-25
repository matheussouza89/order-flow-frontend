import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ProductResponse } from '@/shared/api/types'
import { renderWithProviders } from '@/test/render'
import { ProductCard } from './ProductCard'

const mouse: ProductResponse = {
  id: 'p-1',
  name: 'Mouse sem fio',
  description: 'Sensor de 26.000 DPI, 63 g e bateria para 90 horas.',
  price: 279.9,
  createdAt: '2026-11-18T12:00:00Z',
  updatedAt: '2026-11-18T12:00:00Z',
}

describe('ProductCard', () => {
  it('mostra nome como link, descrição, preço e o quadro', async () => {
    await renderWithProviders(<ProductCard product={mouse} />)
    expect(await screen.findByRole('link', { name: 'Mouse sem fio' })).toHaveAttribute(
      'href',
      '/produtos/p-1',
    )
    expect(screen.getByText('Sensor de 26.000 DPI, 63 g e bateria para 90 horas.')).toHaveClass(
      'line-clamp-2',
    )
    expect(screen.getByText('R$ 279,90')).toBeInTheDocument()
    expect(screen.getByTestId('quadro')).toHaveTextContent('Mouse')
  })

  it('reserva o espaço da descrição quando ela não existe', async () => {
    await renderWithProviders(<ProductCard product={{ ...mouse, description: null }} />)
    const description = await screen.findByTestId('descricao')
    expect(description).toHaveAttribute('data-empty', 'true')
    expect(description).toBeEmptyDOMElement()
  })

  it('mostra a ação recebida embaixo', async () => {
    await renderWithProviders(
      <ProductCard product={mouse} action={<button type="button">Adicionar</button>} />,
    )
    expect(await screen.findByRole('button', { name: 'Adicionar' })).toBeInTheDocument()
  })
})
