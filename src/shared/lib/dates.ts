import type { IsoDate } from '@/shared/api/types'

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

const DAY_MS = 86_400_000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const BR_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/

const calendarFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const clockFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0')
}

function toUtcDay(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)
}

function fromUtcDay(ms: number): IsoDate {
  const date = new Date(ms)
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function todayInSaoPaulo(now: Date = new Date()): IsoDate {
  const found = Object.fromEntries(
    calendarFormatter.formatToParts(now).map((part) => [part.type, part.value]),
  )
  return `${found.year}-${found.month}-${found.day}`
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcDay(toUtcDay(date) + days * DAY_MS)
}

export function daysInclusive(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcDay(to) - toUtcDay(from)) / DAY_MS) + 1
}

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) {
    return false
  }
  return fromUtcDay(toUtcDay(value)) === value
}

export function parseBrDate(text: string): IsoDate | null {
  const match = BR_DATE.exec(text.trim())
  if (!match) {
    return null
  }
  const [, day, month, year] = match
  const date = `${year}-${month}-${day}`
  return isIsoDate(date) ? date : null
}

export function formatDate(date: IsoDate): string {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

export function formatShortDate(date: IsoDate): string {
  const [, month, day] = date.split('-')
  return `${day}/${month}`
}

export function formatClock(ms: number): string {
  return clockFormatter.format(ms)
}
