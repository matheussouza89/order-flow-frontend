import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusMarker } from './StatusMarker'

describe('StatusMarker', () => {
  it('sempre mostra o rótulo como texto, nunca só a cor', () => {
    render(<StatusMarker color="confirmed" label="Confirmado" />)
    expect(screen.getByText('Confirmado')).toBeInTheDocument()
  })

  it('marca o quadrado vazado e o que gira', () => {
    const { container } = render(
      <>
        <StatusMarker color="pending" hollow label="Pendente" />
        <StatusMarker color="processing" spinning label="Processando" />
      </>,
    )
    const marks = container.querySelectorAll('[data-mark]')
    expect(marks[0]).toHaveAttribute('data-mark', 'hollow')
    expect(marks[1]).toHaveAttribute('data-mark', 'spinning')
  })
})
