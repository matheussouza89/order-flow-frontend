import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('usa os tokens de cada variante', () => {
    render(
      <>
        <Button variant="primary">Finalizar compra</Button>
        <Button variant="secondary">Copiar número</Button>
        <Button variant="danger">Cancelar pedido</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Finalizar compra' }).className).toContain(
      'bg-accent',
    )
    const secondary = screen.getByRole('button', { name: 'Copiar número' }).className
    expect(secondary).toContain('text-accent')
    expect(secondary).toContain('border-line')
    expect(screen.getByRole('button', { name: 'Cancelar pedido' }).className).toContain(
      'text-danger-mark',
    )
  })

  it('tem 44px no tamanho padrão e 36px no pequeno', () => {
    render(
      <>
        <Button>Padrão</Button>
        <Button size="sm">Pequeno</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Padrão' }).className).toContain('h-11')
    expect(screen.getByRole('button', { name: 'Pequeno' }).className).toContain('h-9')
  })

  it('em envio, fica desativado, mostra o marcador girando e mantém o rótulo', () => {
    render(<Button pending>Confirmar compra</Button>)
    const button = screen.getByRole('button', { name: 'Confirmar compra' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button.querySelector('[data-spinner]')).not.toBeNull()
  })
})
