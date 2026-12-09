import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  describeFailure,
  describeLongAction,
  FORBIDDEN_TEXT,
  isTransient,
  toApiFailure,
  type ApiFailure,
} from './failure'

function httpError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() }
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse
  return new AxiosError('falhou', 'ERR_BAD_RESPONSE', config, null, response)
}

describe('toApiFailure', () => {
  it('lê o ErrorResponse de uma resposta HTTP', () => {
    const body = { status: 503, message: 'Service unavailable: catalog', errors: {} }
    expect(toApiFailure(httpError(503, body))).toEqual({
      kind: 'http',
      status: 503,
      message: 'Service unavailable: catalog',
      errors: {},
    })
  })

  it('aceita corpo que não é ErrorResponse', () => {
    expect(toApiFailure(httpError(403, 'Invalid CORS request'))).toEqual({
      kind: 'http',
      status: 403,
      message: '',
      errors: {},
    })
  })

  it('reconhece erro de rede', () => {
    expect(toApiFailure(new AxiosError('Network Error', 'ERR_NETWORK'))).toEqual({
      kind: 'network',
    })
  })

  it('reconhece tempo esgotado', () => {
    expect(toApiFailure(new AxiosError('timeout', 'ECONNABORTED'))).toEqual({ kind: 'timeout' })
  })
})

describe('isTransient', () => {
  const http = (status: number): ApiFailure => ({ kind: 'http', status, message: '', errors: {} })

  it.each([
    [{ kind: 'network' } as ApiFailure, true],
    [{ kind: 'timeout' } as ApiFailure, true],
    [http(503), true],
    [http(504), true],
    [http(400), false],
    [http(401), false],
    [http(404), false],
    [http(409), false],
  ])('%o → %s', (failure, expected) => {
    expect(isTransient(failure)).toBe(expected)
  })
})

describe('describeFailure', () => {
  it('troca o 403 pelo aviso de conta sem acesso de administrador', () => {
    expect(
      describeFailure(httpError(403, { status: 403, message: 'Forbidden', errors: {} }), 'x'),
    ).toBe(FORBIDDEN_TEXT)
  })

  it('usa o texto da tela para as outras falhas', () => {
    expect(describeFailure(httpError(503, {}), 'Os pedidos não carregaram')).toBe(
      'Os pedidos não carregaram',
    )
  })

  it('diz o que fazer quando falta acesso', () => {
    expect(FORBIDDEN_TEXT).toBe(
      'Sua conta não tem acesso de administrador. Entre de novo com uma conta de administrador.',
    )
  })
})

describe('describeLongAction', () => {
  it('504 e tempo esgotado podem ainda estar rodando', () => {
    expect(describeLongAction(httpError(504, {}), 'pedidos')).toBe(
      'Pode ainda estar rodando. Atualize em instantes.',
    )
    expect(describeLongAction(new AxiosError('tempo', 'ECONNABORTED'), 'pedidos')).toBe(
      'Pode ainda estar rodando. Atualize em instantes.',
    )
  })

  it('503 e rede fora dizem que nada se perdeu', () => {
    expect(describeLongAction(httpError(503, {}), 'pedidos')).toBe(
      'O serviço de pedidos não respondeu. Nada se perdeu. Tente de novo.',
    )
    expect(describeLongAction(new AxiosError('rede', 'ERR_NETWORK'), 'notificações')).toBe(
      'O serviço de notificações não respondeu. Nada se perdeu. Tente de novo.',
    )
  })

  it('403 diz que a conta não tem acesso', () => {
    expect(describeLongAction(httpError(403, {}), 'pedidos')).toBe(FORBIDDEN_TEXT)
  })

  it('outro erro pede para tentar de novo', () => {
    expect(describeLongAction(httpError(500, {}), 'pedidos')).toBe(
      'Não deu para concluir agora. Tente de novo.',
    )
  })
})
