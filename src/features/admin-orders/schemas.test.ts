import { describe, expect, it } from 'vitest'
import { adminOrdersSearchSchema } from './schemas'

describe('adminOrdersSearchSchema', () => {
  it('volta ao padrão com valores inválidos', () => {
    expect(adminOrdersSearchSchema.parse({ page: 'abc', ordem: 'xyz' })).toEqual({
      page: 1,
      ordem: 'recentes',
    })
  })

  it('lê a página e a ordem', () => {
    expect(adminOrdersSearchSchema.parse({ page: '2', ordem: 'status' })).toEqual({
      page: 2,
      ordem: 'status',
    })
  })
})
