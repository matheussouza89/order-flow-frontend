import { describe, expect, it } from 'vitest'
import { NOTIFICATION_SLUGS, notificationsSearchSchema } from './schemas'

describe('notificationsSearchSchema', () => {
  it('abre em Falhou na primeira página com valores inválidos', () => {
    expect(notificationsSearchSchema.parse({ estado: 'foo', page: 'x' })).toEqual({
      estado: 'falhou',
      page: 1,
    })
  })

  it('cada endereço aponta para um estado da API', () => {
    expect(NOTIFICATION_SLUGS['na-fila']).toBe('PENDING')
    expect(Object.keys(NOTIFICATION_SLUGS)).toEqual([
      'falhou',
      'na-fila',
      'enviada',
      'sem-destinatario',
      'substituida',
    ])
  })
})
