import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBlock } from './ErrorBlock'

describe('ErrorBlock', () => {
  it('mostra título, texto e tenta de novo', async () => {
    const onRetry = vi.fn()
    render(
      <ErrorBlock
        title="Mais vendidos"
        text="Não deu para carregar: o serviço de vendas não respondeu."
        onRetry={onRetry}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Mais vendidos')
    expect(
      screen.getByText('Não deu para carregar: o serviço de vendas não respondeu.'),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('usa o botão de contorno dentro de um bloco', () => {
    render(<ErrorBlock title="Falhou" onRetry={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Tentar de novo' }).className).toContain(
      'text-accent',
    )
  })

  it('usa o botão cheio quando ocupa a tela', () => {
    render(<ErrorBlock title="Falhou" prominent onRetry={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Tentar de novo' }).className).toContain('bg-accent')
  })
})
