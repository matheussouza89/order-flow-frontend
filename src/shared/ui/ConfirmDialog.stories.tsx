import type { Meta, StoryObj } from '@storybook/react-vite'
import { ConfirmDialog } from './ConfirmDialog'

const meta = {
  title: 'Design system/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    open: true,
    onOpenChange: () => undefined,
    onConfirm: () => undefined,
    title: 'Excluir Mouse sem fio?',
    description:
      'A exclusão é definitiva. O produto sai do catálogo e dos carrinhos de quem o tinha. Pedidos já feitos não mudam.',
    keepLabel: 'Manter produto',
    confirmLabel: 'Excluir produto',
  },
} satisfies Meta<typeof ConfirmDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Excluir: Story = {}
export const Cancelar: Story = {
  args: {
    title: 'Cancelar o pedido 3f2a9c41?',
    description:
      'Se houve cobrança, o valor não volta sozinho: o estorno é feito fora do OrderFlow.',
    keepLabel: 'Manter pedido',
    confirmLabel: 'Cancelar pedido',
  },
}
export const Enviando: Story = { args: { pending: true } }
