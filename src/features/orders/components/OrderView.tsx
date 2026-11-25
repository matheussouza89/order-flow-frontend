import type { OrderResponse } from '@/shared/api/types'
import { shortId } from '@/shared/lib/ids'
import { Note } from '@/shared/ui/Note'
import { PageHeader } from '@/shared/ui/PageHeader'
import { orderStatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { OrderItems } from './OrderItems'

type OrderViewProps = { order: OrderResponse; notice: string | null }

export function OrderView({ order, notice }: OrderViewProps) {
  return (
    <>
      <PageHeader
        title={`Pedido ${shortId(order.id)}`}
        subtitle={<StatusMarker {...orderStatusView(order.status)} />}
      />
      <div className="grid gap-4">
        {notice && <Note tone="info">{notice}</Note>}
        <OrderItems order={order} showTotal />
      </div>
    </>
  )
}
