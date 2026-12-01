import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CopyButton } from './CopyButton'
import { Toaster } from './Toaster'

describe('CopyButton', () => {
  it('copia o valor e avisa', async () => {
    const user = userEvent.setup()
    render(
      <>
        <CopyButton value="3f2a9c41-0000-4000-8000-000000000001" />
        <Toaster />
      </>,
    )
    await user.click(screen.getByRole('button', { name: 'Copiar número' }))
    expect(await navigator.clipboard.readText()).toBe('3f2a9c41-0000-4000-8000-000000000001')
    expect(await screen.findByText('Número copiado')).toBeInTheDocument()
  })

  it('aceita outro nome', () => {
    render(<CopyButton value="x" label="Copiar número do pedido 3f2a9c41" />)
    expect(
      screen.getByRole('button', { name: 'Copiar número do pedido 3f2a9c41' }),
    ).toBeInTheDocument()
  })
})
