import type { Meta, StoryObj } from '@storybook/react-vite'
import { Note } from './Note'

const meta = {
  title: 'Design system/Note',
  component: Note,
  args: {
    tone: 'info',
    children: 'Sua sessão terminou. Entre de novo para continuar de onde parou.',
  },
} satisfies Meta<typeof Note>

export default meta
type Story = StoryObj<typeof meta>

export const Informacao: Story = {}
export const Sucesso: Story = { args: { tone: 'success', children: 'Adicionado ao carrinho' } }
export const Atencao: Story = {
  args: { tone: 'warning', children: 'Um item saiu do catálogo e foi tirado do carrinho.' },
}
export const Erro: Story = {
  args: { tone: 'danger', children: 'O catálogo não respondeu. Nada foi criado. Tente de novo.' },
}
