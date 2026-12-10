import { isAxiosError } from 'axios'

export type ApiFailure =
  | { kind: 'http'; status: number; message: string; errors: Record<string, string> }
  | { kind: 'network' }
  | { kind: 'timeout' }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readErrors(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

export function toApiFailure(error: unknown): ApiFailure {
  if (isAxiosError(error) && error.response) {
    const data: unknown = error.response.data
    return {
      kind: 'http',
      status: error.response.status,
      message: isRecord(data) && typeof data.message === 'string' ? data.message : '',
      errors: isRecord(data) ? readErrors(data.errors) : {},
    }
  }
  if (isAxiosError(error) && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')) {
    return { kind: 'timeout' }
  }
  return { kind: 'network' }
}

export function isTransient(failure: ApiFailure): boolean {
  if (failure.kind !== 'http') return true
  return failure.status === 503 || failure.status === 504
}

export const FORBIDDEN_TEXT =
  'Sua conta não tem acesso de administrador. Entre de novo com uma conta de administrador.'

export function describeFailure(error: unknown, fallback: string): string {
  const failure = toApiFailure(error)
  return failure.kind === 'http' && failure.status === 403 ? FORBIDDEN_TEXT : fallback
}

export function isStillRunning(failure: ApiFailure): boolean {
  return failure.kind === 'timeout' || (failure.kind === 'http' && failure.status === 504)
}

export function describeLongAction(error: unknown, unavailableText: string): string {
  const failure = toApiFailure(error)
  if (failure.kind === 'http' && failure.status === 403) return FORBIDDEN_TEXT
  if (isStillRunning(failure)) return 'Pode ainda estar rodando. Atualize em instantes.'
  if (failure.kind === 'network' || (failure.kind === 'http' && failure.status === 503)) {
    return unavailableText
  }
  return 'Não deu para concluir agora. Tente de novo.'
}
