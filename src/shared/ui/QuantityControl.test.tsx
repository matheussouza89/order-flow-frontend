import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QuantityControl } from './QuantityControl'

describe('QuantityControl', () => {
  it('tem botões com nome e o valor num output', () => {
    render(<QuantityControl value={2} onChange={() => undefined} label="Quantidade" />)
    expect(screen.getByRole('group', { name: 'Quantidade' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Diminuir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Aumentar' })).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent('2')
  })

  it('desativa Diminuir no mínimo', () => {
    render(<QuantityControl value={1} onChange={() => undefined} label="Quantidade" />)
    expect(screen.getByRole('button', { name: 'Diminuir' })).toBeDisabled()
  })

  it('avisa o valor novo', async () => {
    const onChange = vi.fn()
    render(<QuantityControl value={2} onChange={onChange} label="Quantidade" />)
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir' }))
    expect(onChange.mock.calls).toEqual([[3], [1]])
  })

  it('desativa tudo quando travado', () => {
    render(<QuantityControl value={2} onChange={() => undefined} label="Quantidade" disabled />)
    expect(screen.getByRole('button', { name: 'Diminuir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Aumentar' })).toBeDisabled()
  })
})
