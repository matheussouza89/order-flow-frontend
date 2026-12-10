import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SalesChart } from './SalesChart'

const days = [
  { date: '2026-11-01', total: 120 },
  { date: '2026-11-02', total: 0 },
  { date: '2026-11-03', total: 480.5 },
]

describe('SalesChart', () => {
  it('desenha uma barra por dia, com o dia sem venda marcado', () => {
    const { container } = render(<SalesChart days={days} width={600} />)
    const bars = container.querySelectorAll('[data-day]')
    expect([...bars].map((bar) => bar.getAttribute('data-day'))).toEqual([
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
    ])
    expect(container.querySelector('[data-day="2026-11-02"]')).toHaveAttribute('data-empty')
    expect(container.querySelector('[data-day="2026-11-01"]')).not.toHaveAttribute('data-empty')
  })

  it('tem nome acessível', () => {
    render(<SalesChart days={days} width={600} />)
    expect(screen.getByRole('figure', { name: 'Vendas por dia' })).toBeInTheDocument()
  })
})
