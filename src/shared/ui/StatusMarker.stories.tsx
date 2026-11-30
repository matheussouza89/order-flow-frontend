import type { Meta, StoryObj } from '@storybook/react-vite'
import type { OrderStatus, PaymentStatus } from '@/shared/api/types'
import { orderStatusView, paymentStatusView } from './status'
import { StatusMarker } from './StatusMarker'

const meta = {
  title: 'Design system/StatusMarker',
  component: StatusMarker,
  args: { color: 'confirmed', label: 'Confirmado' },
} satisfies Meta<typeof StatusMarker>

export default meta
type Story = StoryObj<typeof meta>

const orders: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const payments: PaymentStatus[] = ['PENDING', 'APPROVED', 'DECLINED', 'FAILED']

export const Todos: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-2">
      <div className="grid gap-2">
        {orders.map((status) => (
          <StatusMarker key={status} {...orderStatusView(status)} />
        ))}
      </div>
      <div className="grid gap-2">
        {payments.map((status) => (
          <StatusMarker key={status} {...paymentStatusView(status)} />
        ))}
        <StatusMarker color="processing" spinning label="Processando" />
      </div>
    </div>
  ),
}
