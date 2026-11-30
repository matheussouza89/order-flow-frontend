import type { Meta, StoryObj } from '@storybook/react-vite'
import { controlClass, Field } from './Field'

const meta = {
  title: 'Design system/Field',
  component: Field,
  args: { label: 'E-mail', children: <input className={controlClass} type="email" /> },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Simples: Story = {}
export const ComDica: Story = {
  args: {
    label: 'Senha nova',
    hint: 'Mínimo de 8 caracteres. Aparelhos já conectados continuam conectados.',
    children: <input className={controlClass} type="password" />,
  },
}
export const ComErro: Story = {
  args: {
    error: 'Escreva o e-mail completo, como nome@exemplo.com.',
    children: <input className={controlClass} type="email" defaultValue="ana@exemplo" />,
  },
}
