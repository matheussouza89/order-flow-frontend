import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { IsoDate } from '@/shared/api/types'
import { DateField } from './DateField'

function Harness({
  initial = '',
  onChange,
  error,
}: {
  initial?: IsoDate | ''
  onChange: (value: IsoDate | '') => void
  error?: string
}) {
  const [value, setValue] = useState<IsoDate | ''>(initial)
  return (
    <DateField
      label="De"
      value={value}
      error={error}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('DateField', () => {
  it('lê a data digitada como dd/mm/aaaa', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.type(screen.getByLabelText('De'), '10/11/2026')
    expect(onChange).toHaveBeenLastCalledWith('2026-11-10')
    expect(screen.getByLabelText('De')).toHaveValue('10/11/2026')
  })

  it('texto incompleto vira vazio sem apagar o que foi digitado', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness initial="2026-11-10" onChange={onChange} />)
    const input = screen.getByLabelText('De')
    expect(input).toHaveValue('10/11/2026')
    await user.clear(input)
    await user.type(input, '10/11')
    expect(onChange).toHaveBeenLastCalledWith('')
    expect(input).toHaveValue('10/11')
  })

  it('o calendário abre em português, e escolher um dia preenche e fecha', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness initial="2026-11-03" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Abrir calendário: De' }))
    expect(await screen.findByRole('grid', { name: /novembro 2026/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /10 de novembro de 2026/i }))
    expect(onChange).toHaveBeenLastCalledWith('2026-11-10')
    expect(screen.getByLabelText('De')).toHaveValue('10/11/2026')
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('com erro, marca o campo como inválido e liga o texto', () => {
    render(<Harness onChange={vi.fn()} error="Informe a data de início." />)
    const input = screen.getByLabelText('De')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Informe a data de início.')
  })
})
