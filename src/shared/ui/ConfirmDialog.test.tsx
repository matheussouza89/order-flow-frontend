import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

function Harness({ onConfirm, pending = false }: { onConfirm: () => void; pending?: boolean }) {
  const [open, setOpen] = useState(true)
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Excluir Mouse sem fio?"
      description="A exclusão é definitiva."
      keepLabel="Manter produto"
      confirmLabel="Excluir produto"
      onConfirm={onConfirm}
      pending={pending}
    />
  )
}

describe('ConfirmDialog', () => {
  it('abre como alerta, com título e descrição', () => {
    render(<Harness onConfirm={vi.fn()} />)
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir Mouse sem fio?' })
    expect(dialog).toHaveAccessibleDescription('A exclusão é definitiva.')
  })

  it('começa com o foco no botão de manter', () => {
    render(<Harness onConfirm={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Manter produto' })).toHaveFocus()
  })

  it('Esc fecha sem confirmar', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    render(<Harness onConfirm={onConfirm} />)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('o botão de manter fecha sem confirmar', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    render(<Harness onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Manter produto' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('o botão de confirmar chama a ação', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    render(<Harness onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Excluir produto' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('em envio, o botão de confirmar fica desativado', () => {
    render(<Harness onConfirm={vi.fn()} pending />)
    expect(screen.getByRole('button', { name: 'Excluir produto' })).toBeDisabled()
  })
})
