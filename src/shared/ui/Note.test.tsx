import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Note } from './Note'

describe('Note', () => {
  it('anuncia erro como alerta', () => {
    render(<Note tone="danger">Não deu para salvar.</Note>)
    expect(screen.getByRole('alert')).toHaveTextContent('Não deu para salvar.')
  })

  it.each(['info', 'success', 'warning'] as const)('anuncia %s como status', (tone) => {
    render(<Note tone={tone}>Aviso</Note>)
    expect(screen.getByRole('status')).toHaveTextContent('Aviso')
  })
})
