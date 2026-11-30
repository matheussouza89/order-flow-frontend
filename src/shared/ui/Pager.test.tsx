import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pager } from './Pager'

describe('Pager', () => {
  it('desativa Anterior na primeira página e mostra a posição', () => {
    render(<Pager page={1} totalPages={8} onChange={() => undefined} label="Páginas de produtos" />)
    expect(screen.getByRole('navigation', { name: 'Páginas de produtos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeEnabled()
    expect(screen.getByText('Página 1 de 8')).toBeInTheDocument()
  })

  it('desativa Próxima na última página', () => {
    render(<Pager page={8} totalPages={8} onChange={() => undefined} label="Páginas" />)
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()
  })

  it('avisa a página escolhida', async () => {
    const onChange = vi.fn()
    render(<Pager page={3} totalPages={8} onChange={onChange} label="Páginas" />)
    await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(onChange.mock.calls).toEqual([[4], [2]])
  })

  it('não aparece com uma página só', () => {
    render(<Pager page={1} totalPages={1} onChange={() => undefined} label="Páginas" />)
    expect(screen.queryByRole('navigation')).toBeNull()
  })
})
