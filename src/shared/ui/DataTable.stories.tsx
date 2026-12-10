import type { Meta, StoryObj } from '@storybook/react-vite'
import { formatMoney } from '@/shared/lib/money'
import { Button } from './Button'
import { dataColumns, DataTable } from './DataTable'

type Row = { id: string; name: string; price: number; changed: string }

const rows: Row[] = [
  { id: '1', name: 'Mouse sem fio', price: 129.9, changed: '18/11, 14:32' },
  { id: '2', name: 'Teclado mecânico TKL', price: 459.8, changed: '17/11, 09:05' },
  { id: '3', name: 'Monitor 27" 4K', price: 2389.6, changed: '12/11, 18:47' },
]

const helper = dataColumns<Row>()

const columns = helper.columns([
  helper.accessor('name', { header: 'Nome' }),
  helper.display({
    id: 'preco',
    header: 'Preço',
    meta: { align: 'right' },
    cell: ({ row }) => formatMoney(row.original.price),
  }),
  helper.accessor('changed', { header: 'Alterado em' }),
  helper.display({
    id: 'acoes',
    header: 'Ações',
    meta: { actions: true },
    cell: ({ row }) => (
      <Button size="sm" aria-label={`Editar: ${row.original.name}`}>
        Editar
      </Button>
    ),
  }),
])

const meta = {
  title: 'Design system/DataTable',
  component: DataTable<Row>,
  args: {
    caption: 'Produtos',
    columns,
    data: rows,
    getRowId: (row: Row) => row.id,
    empty: <p className="text-muted">Nenhum produto ainda</p>,
  },
} satisfies Meta<typeof DataTable<Row>>

export default meta
type Story = StoryObj<typeof meta>

export const Tabela: Story = {}
export const Cartoes: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } }
export const Carregando: Story = { args: { busy: true } }
export const Vazia: Story = { args: { data: [] } }
