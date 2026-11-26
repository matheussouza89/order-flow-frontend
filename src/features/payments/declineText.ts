const REASONS: Record<string, string> = {
  insufficient_funds: 'saldo insuficiente',
}

export function declineText(reason: string | null): string {
  return (reason && REASONS[reason]) || 'o banco não informou o motivo'
}
