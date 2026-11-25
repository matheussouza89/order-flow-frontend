const TIME_ZONE = 'America/Sao_Paulo'

const partsFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function parseInstant(iso: string): Date {
  return new Date(iso.replace(/(\.\d{3})\d+/, '$1'))
}

function parts(iso: string) {
  const found = Object.fromEntries(
    partsFormatter.formatToParts(parseInstant(iso)).map((part) => [part.type, part.value]),
  )
  return {
    day: found.day ?? '',
    month: found.month ?? '',
    year: found.year ?? '',
    hour: found.hour ?? '',
    minute: found.minute ?? '',
  }
}

export function formatDateTime(iso: string): string {
  const { day, month, year, hour, minute } = parts(iso)
  return `${day}/${month}/${year}, ${hour}:${minute}`
}

export function formatDayTime(iso: string): string {
  const { day, month, hour, minute } = parts(iso)
  return `${day}/${month}, ${hour}:${minute}`
}
