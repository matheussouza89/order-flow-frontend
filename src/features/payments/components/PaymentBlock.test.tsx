import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { PaymentResponse } from '@/shared/api/types'
import { PaymentBlock } from './PaymentBlock'

const approved: PaymentResponse = {
  id: 'p',
  orderId: 'o',
  amount: 10,
  status: 'APPROVED',
  gatewayReference: 'ch_8f2k1q9x3m0z',
  reason: null,
  createdAt: '2026-11-18T17:32:00Z',
  updatedAt: '2026-11-18T17:32:00Z',
}

describe('PaymentBlock', () => {
  it('processando gira e explica que atualiza sozinho', () => {
    const { container } = render(
      <PaymentBlock view="processing" payment={null} onCheckAgain={vi.fn()} />,
    )
    expect(screen.getByText('Processando')).toBeInTheDocument()
    expect(container.querySelector('[data-mark="spinning"]')).not.toBeNull()
    expect(screen.getByText('Atualiza sozinho. Costuma levar alguns segundos.')).toBeInTheDocument()
  })

  it('aprovado mostra a data', () => {
    render(<PaymentBlock view="approved" payment={approved} onCheckAgain={vi.fn()} />)
    expect(screen.getByText('Aprovado')).toBeInTheDocument()
    expect(screen.getByText('Pago em 18/11/2026, 14:32.')).toBeInTheDocument()
  })

  it('recusado traduz o motivo e mostra a ação de cancelar', () => {
    render(
      <PaymentBlock
        view="declined"
        payment={{ ...approved, status: 'DECLINED', reason: 'insufficient_funds' }}
        onCheckAgain={vi.fn()}
        cancelAction={<button type="button">Cancelar pedido</button>}
      />,
    )
    expect(screen.getByText('Recusado')).toBeInTheDocument()
    expect(
      screen.getByText('O banco recusou a cobrança: saldo insuficiente. O pedido não foi pago.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument()
  })

  it('falhou não promete que não houve cobrança e não mostra o motivo técnico', () => {
    render(
      <PaymentBlock
        view="failed"
        payment={{ ...approved, status: 'FAILED', reason: 'java.net.SocketTimeoutException' }}
        onCheckAgain={vi.fn()}
        cancelAction={<button type="button">Cancelar pedido</button>}
      />,
    )
    expect(
      screen.getByText(
        'Não foi possível concluir o pagamento. Confira o extrato antes de comprar de novo: a cobrança pode ter acontecido.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/SocketTimeout/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).toBeNull()
  })

  it('sem resposta oferece verificar de novo', () => {
    const onCheckAgain = vi.fn()
    render(<PaymentBlock view="no-answer" payment={null} onCheckAgain={onCheckAgain} />)
    expect(screen.getByText('Sem resposta ainda')).toBeInTheDocument()
    expect(
      screen.getByText(
        'O pedido está confirmado. A resposta do pagamento está demorando mais que o normal.',
      ),
    ).toBeInTheDocument()
    screen.getByRole('button', { name: 'Verificar de novo' }).click()
    expect(onCheckAgain).toHaveBeenCalledTimes(1)
  })

  it('indisponível oferece tentar de novo', () => {
    render(<PaymentBlock view="unavailable" payment={null} onCheckAgain={vi.fn()} />)
    expect(screen.getByText('Indisponível agora')).toBeInTheDocument()
    expect(
      screen.getByText('Não deu para consultar o pagamento. O pedido continua confirmado.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })

  it('sem pagamento', () => {
    render(<PaymentBlock view="no-payment" payment={null} onCheckAgain={vi.fn()} />)
    expect(screen.getByText('Sem pagamento')).toBeInTheDocument()
  })
})

describe('PaymentBlock para o admin', () => {
  it('aprovado mostra a referência no gateway', () => {
    render(
      <PaymentBlock
        audience="admin"
        view="approved"
        payment={{ ...approved, gatewayReference: 'ch_abc123def456' }}
        onCheckAgain={vi.fn()}
      />,
    )
    expect(screen.getByText('Aprovado')).toBeInTheDocument()
    expect(screen.getByText('Referência no gateway: ch_abc123def456.')).toBeInTheDocument()
  })

  it('recusado traduz o motivo e diz que nada foi cobrado', () => {
    render(
      <PaymentBlock
        audience="admin"
        view="declined"
        payment={{ ...approved, status: 'DECLINED', reason: 'insufficient_funds' }}
        onCheckAgain={vi.fn()}
      />,
    )
    expect(screen.getByText('Motivo: saldo insuficiente. Nada foi cobrado.')).toBeInTheDocument()
  })

  it('falhou manda conferir o gateway antes de cancelar', () => {
    render(
      <PaymentBlock
        audience="admin"
        view="failed"
        payment={{ ...approved, status: 'FAILED', reason: 'SocketTimeoutException' }}
        onCheckAgain={vi.fn()}
      />,
    )
    expect(
      screen.getByText(
        'A cobrança pode ter acontecido: confira no gateway de pagamento antes de cancelar.',
      ),
    ).toBeInTheDocument()
  })

  it('indisponível usa o texto da loja', () => {
    render(
      <PaymentBlock audience="admin" view="unavailable" payment={null} onCheckAgain={vi.fn()} />,
    )
    expect(
      screen.getByText('Não deu para consultar o pagamento. O pedido continua confirmado.'),
    ).toBeInTheDocument()
  })
})
