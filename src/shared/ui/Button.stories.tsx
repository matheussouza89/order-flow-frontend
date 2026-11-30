import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'

const meta = {
  title: 'Design system/Button',
  component: Button,
  args: { children: 'Finalizar compra' },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Principal: Story = { args: { variant: 'primary' } }
export const Secundario: Story = { args: { variant: 'secondary', children: 'Copiar número' } }
export const Destrutivo: Story = { args: { variant: 'danger', children: 'Cancelar pedido' } }
export const Pequeno: Story = { args: { size: 'sm', children: 'Marcar enviado' } }
export const EmEnvio: Story = {
  args: { variant: 'primary', pending: true, children: 'Confirmar compra' },
}
export const Desativado: Story = { args: { disabled: true, children: 'Anterior' } }
