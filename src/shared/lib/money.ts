const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatMoney(value: number): string {
  return brl.format(value)
}

export function toCents(value: number): number {
  return Math.round(value * 100)
}
