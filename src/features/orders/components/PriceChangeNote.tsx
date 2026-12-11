import { formatMoney } from '@/shared/lib/money'
import { Note } from '@/shared/ui/Note'
import type { PriceChange } from '../priceSnapshot'

export function PriceChangeNote({ change }: { change: PriceChange }) {
  const sentences = change.items.map(
    (item) =>
      `O preço de ${item.productName} ${item.after < item.before ? 'baixou' : 'subiu'} de ${formatMoney(item.before)} para ${formatMoney(item.after)} desde que o item entrou no carrinho.`,
  )
  return (
    <Note tone="warning">
      <p>{[...sentences, 'O total abaixo já usa o preço novo.'].join(' ')}</p>
      <p className="mt-1">
        O total passou de {formatMoney(change.totalBefore)} para {formatMoney(change.totalAfter)}.
      </p>
    </Note>
  )
}
