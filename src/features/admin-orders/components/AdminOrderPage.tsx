import { OrderItems, OrderSteps, useOrder } from '@/features/orders'
import { PaymentBlock, usePayment } from '@/features/payments'
import type { OrderResponse } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/dates'
import { shortId } from '@/shared/lib/ids'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { CopyButton } from '@/shared/ui/CopyButton'
import { PageHeader } from '@/shared/ui/PageHeader'
import { orderStatusView } from '@/shared/ui/status'
import { StatusMarker } from '@/shared/ui/StatusMarker'
import { CancelOrderButton } from './CancelOrderButton'
import { OrderActions } from './OrderActions'

function AdminOrderView({ order }: { order: OrderResponse }) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const payment = usePayment(order)

  const paymentBlock = (
    <PaymentBlock
      audience="admin"
      view={payment.view}
      payment={payment.payment}
      onCheckAgain={payment.checkAgain}
    />
  )

  return (
    <>
      <PageHeader
        title={`Pedido ${shortId(order.id)}`}
        subtitle={
          <div className="grid gap-2">
            <span>Feito em {formatDateTime(order.createdAt)}</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm break-all text-ink">{order.id}</span>
              <CopyButton value={order.id} />
            </div>
          </div>
        }
        actions={
          <>
            <CancelOrderButton order={order} payment={payment.view} />
            <OrderActions order={order} payment={payment.loading ? 'loading' : payment.view} />
          </>
        }
      />
      <div className="grid gap-4">
        {order.status === 'CANCELLED' ? (
          <div className="rounded-box border border-line bg-surface p-4">
            <StatusMarker {...orderStatusView('CANCELLED')} />
          </div>
        ) : (
          <OrderSteps status={order.status} vertical={mobile} />
        )}
        {mobile ? (
          <>
            {paymentBlock}
            <OrderItems order={order} showTotal />
          </>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[1fr_288px]">
            <OrderItems order={order} showTotal />
            {paymentBlock}
          </div>
        )}
      </div>
    </>
  )
}

export function AdminOrderPage({ orderId }: { orderId: string }) {
  const { data: order } = useOrder(orderId)
  if (!order) return null
  return <AdminOrderView order={order} />
}
