import { useEffect, useState } from 'react'
import { useOrder } from '../hooks/useOrder'
import { clearPriceSnapshot } from '../priceSnapshot'
import { OrderView } from './OrderView'
import { ReviewView } from './ReviewView'

export function OrderPage({ orderId }: { orderId: string }) {
  const { data: order } = useOrder(orderId)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (order && order.status !== 'PENDING') clearPriceSnapshot(order.id)
  }, [order])

  if (!order) return null
  if (order.status === 'PENDING') return <ReviewView order={order} onNotice={setNotice} />
  return <OrderView order={order} notice={notice} />
}
