const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

export function shortId(id: string): string {
  return id.slice(0, 8)
}

export function extractUuids(text: string): string[] {
  return text.match(UUID) ?? []
}
