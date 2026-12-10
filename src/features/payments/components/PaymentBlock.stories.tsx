import type { Meta, StoryObj } from '@storybook/react-vite'
import type { PaymentResponse } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { PaymentBlock } from './PaymentBlock'

const payment: PaymentResponse = {
  id: 'p',
  orderId: 'o',
  amount: 769.8,
  status: 'APPROVED',
  gatewayReference: 'ch_8f2k1q9x3m0z',
  reason: null,
  createdAt: '2026-11-18T17:32:00Z',
  updatedAt: '2026-11-18T17:32:00Z',
}

const meta = {
  title: 'Pedido/Bloco de pagamento',
  component: PaymentBlock,
  args: { view: 'processing', payment: null, onCheckAgain: () => undefined },
  decorators: [
    (Story) => (
      <div className="max-w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PaymentBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Processando: Story = {}
export const Aprovado: Story = { args: { view: 'approved', payment } }
export const Recusado: Story = {
  args: {
    view: 'declined',
    payment: { ...payment, status: 'DECLINED', reason: 'insufficient_funds' },
    cancelAction: (
      <Button variant="danger" size="sm">
        Cancelar pedido
      </Button>
    ),
  },
}
export const Falhou: Story = { args: { view: 'failed', payment: { ...payment, status: 'FAILED' } } }
export const SemResposta: Story = { args: { view: 'no-answer' } }
export const Indisponivel: Story = { args: { view: 'unavailable' } }
export const SemPagamento: Story = { args: { view: 'no-payment' } }
export const AdminAprovado: Story = { args: { view: 'approved', payment, audience: 'admin' } }
export const AdminRecusado: Story = {
  args: {
    view: 'declined',
    payment: { ...payment, status: 'DECLINED', reason: 'insufficient_funds' },
    audience: 'admin',
  },
}
export const AdminFalhou: Story = {
  args: { view: 'failed', payment: { ...payment, status: 'FAILED' }, audience: 'admin' },
}
