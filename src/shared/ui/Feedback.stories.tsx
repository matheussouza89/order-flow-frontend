import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ErrorBlock } from './ErrorBlock'
import { PageHeader } from './PageHeader'
import { Pager } from './Pager'
import { QuantityControl } from './QuantityControl'

const meta = {
  title: 'Design system/Controles e erros',
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const ErroNoBloco: Story = {
  render: () => (
    <ErrorBlock
      title="Mais vendidos"
      text="Não deu para carregar: o serviço de vendas não respondeu."
      onRetry={() => undefined}
    />
  ),
}

export const ErroNaTela: Story = {
  render: () => (
    <ErrorBlock
      prominent
      title="Não deu para carregar o pedido"
      text="O serviço de pedidos não respondeu. Seus pedidos continuam guardados."
      onRetry={() => undefined}
    />
  ),
}

export const Paginacao: Story = {
  render: function Render() {
    const [page, setPage] = useState(1)
    return <Pager page={page} totalPages={8} onChange={setPage} label="Páginas de produtos" />
  },
}

export const Quantidade: Story = {
  render: function Render() {
    const [value, setValue] = useState(1)
    return <QuantityControl value={value} onChange={setValue} label="Quantidade" />
  },
}

export const Cabecalho: Story = {
  render: () => <PageHeader title="Meus pedidos" subtitle="7 pedidos" />,
}
