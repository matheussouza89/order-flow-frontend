import type { ReactNode } from 'react'
import { formatMoney } from '@/shared/lib/money'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'
import { cn } from '@/shared/lib/utils'

type CartTotalBarProps = { total: number; children: ReactNode }

export function CartTotalBar({ total, children }: CartTotalBarProps) {
  const fixed = useMediaQuery(MOBILE_QUERY)
  return (
    <div
      data-testid="barra-total"
      data-fixed={fixed ? 'true' : 'false'}
      className={cn(
        'grid content-start gap-3 bg-surface',
        fixed
          ? 'fixed inset-x-0 bottom-0 z-20 border-t border-line px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#10213f14]'
          : 'rounded-box border border-line p-4',
      )}
    >
      <div className="flex items-baseline justify-between">
        <span className="font-medium">Total</span>
        <span data-testid="total-carrinho" className="num font-cond text-2xl font-bold">
          {formatMoney(total)}
        </span>
      </div>
      {children}
    </div>
  )
}
