import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'

describe('Field', () => {
  it('liga rótulo, dica e erro ao controle', () => {
    render(
      <Field label="Senha" hint="Mínimo de 8 caracteres." error="A senha é curta.">
        <input type="password" />
      </Field>,
    )
    const input = screen.getByLabelText('Senha')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const describedBy = input.getAttribute('aria-describedby')?.split(' ') ?? []
    const texts = describedBy.map((id) => document.getElementById(id)?.textContent)
    expect(texts).toEqual(['A senha é curta.', 'Mínimo de 8 caracteres.'])
  })

  it('sem erro, não marca o controle como inválido', () => {
    render(
      <Field label="Nome">
        <input />
      </Field>,
    )
    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('aria-invalid')
  })
})
