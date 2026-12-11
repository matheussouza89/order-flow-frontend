const REASONS: Record<string, string> = {
  insufficient_funds: 'saldo insuficiente',
}

export function declineText(reason: string | null): string {
  return reason !== null && Object.hasOwn(REASONS, reason)
    ? REASONS[reason]!
    : 'o banco não informou o motivo'
}
