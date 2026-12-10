import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { dataColumns, DataTable } from './DataTable'

type Row = { id: string; name: string; price: string }

const helper = dataColumns<Row>()
const columns = helper.columns([
  helper.accessor('name', { header: 'Nome' }),
  helper.accessor('price', { header: 'Preço', meta: { align: 'right' } }),
  helper.display({
    id: 'acoes',
    header: 'Ações',
    meta: { actions: true },
    cell: ({ row }) => <button type="button">Editar {row.original.name}</button>,
  }),
])

const rows: Row[] = [
  { id: 'a', name: 'Mouse sem fio', price: 'R$ 279,90' },
  { id: 'b', name: 'Teclado mecânico TKL', price: 'R$ 489,90' },
]

function table(data: Row[], busy = false) {
  return (
    <DataTable
      caption="Produtos"
      columns={columns}
      data={data}
      getRowId={(row) => row.id}
      busy={busy}
      empty={<p>Nenhum produto ainda</p>}
    />
  )
}

describe('DataTable', () => {
  it('no computador, é uma tabela com legenda e um cabeçalho por coluna', async () => {
    await renderWithProviders(table(rows), { width: 1280 })
    const found = await screen.findByRole('table', { name: 'Produtos' })
    const headers = within(found).getAllByRole('columnheader')
    expect(headers.map((header) => header.textContent)).toEqual(['Nome', 'Preço', 'Ações'])
    expect(within(found).getAllByRole('row')).toHaveLength(3)
    expect(within(found).getByRole('cell', { name: 'R$ 279,90' })).toHaveClass('text-right')
  })

  it('no celular, cada linha vira um card', async () => {
    await renderWithProviders(table(rows), { width: 360 })
    const list = await screen.findByRole('list', { name: 'Produtos' })
    const cards = within(list).getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    const first = cards[0]!
    expect(within(first).getByRole('heading', { name: 'Mouse sem fio' })).toBeInTheDocument()
    expect(within(first).getByText('Preço')).toBeInTheDocument()
    expect(within(first).getByText('R$ 279,90')).toBeInTheDocument()
    expect(within(first).queryByText('Ações')).not.toBeInTheDocument()
    const action = within(first).getByRole('button', { name: 'Editar Mouse sem fio' })
    expect(first.lastElementChild).toContainElement(action)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('sem linhas, mostra o vazio', async () => {
    await renderWithProviders(table([]), { width: 1280 })
    expect(await screen.findByText('Nenhum produto ainda')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('ocupado, marca aria-busy', async () => {
    await renderWithProviders(table(rows, true), { width: 1280 })
    expect(await screen.findByRole('table', { name: 'Produtos' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })
})
