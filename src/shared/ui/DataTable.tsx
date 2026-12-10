import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type Cell,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'

const features = tableFeatures({})

type Features = typeof features

export type DataColumnMeta = { align?: 'right'; actions?: boolean }

export type DataColumn<T extends RowData> = ColumnDef<Features, T, unknown>

export function dataColumns<T extends RowData>() {
  return createColumnHelper<Features, T>()
}

type DataTableProps<T extends RowData> = {
  caption: string
  columns: DataColumn<T>[]
  data: T[]
  getRowId: (row: T) => string
  busy?: boolean
  empty: ReactNode
}

function metaOf(cell: { column: { columnDef: { meta?: unknown } } }): DataColumnMeta {
  return (cell.column.columnDef.meta ?? {}) as DataColumnMeta
}

function labelOf(cell: { column: { id: string; columnDef: { header?: unknown } } }): string {
  const header = cell.column.columnDef.header
  return typeof header === 'string' ? header : cell.column.id
}

export function DataTable<T extends RowData>({
  caption,
  columns,
  data,
  getRowId,
  busy = false,
  empty,
}: DataTableProps<T>) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => getRowId(row),
  })

  if (data.length === 0) {
    return <>{empty}</>
  }

  const busyClass = busy ? 'opacity-60 transition-opacity' : undefined
  const rows = table.getRowModel().rows

  if (mobile) {
    return (
      <ul
        aria-label={caption}
        aria-busy={busy || undefined}
        className={cn('grid gap-3', busyClass)}
      >
        {rows.map((row) => {
          const [titleCell, ...rest] = row.getAllCells() as Cell<Features, T, unknown>[]
          const pairs = rest.filter((cell) => !metaOf(cell).actions)
          const actions = rest.filter((cell) => metaOf(cell).actions)
          return (
            <li
              key={row.id}
              className="grid gap-3 rounded-box border border-line bg-surface px-4 py-3"
            >
              {titleCell && (
                <h3 className="font-semibold">
                  <table.FlexRender cell={titleCell} />
                </h3>
              )}
              {pairs.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {pairs.map((cell) => (
                    <div key={cell.id} className="contents">
                      <dt className="text-muted">{labelOf(cell)}</dt>
                      <dd className="num text-right">
                        <table.FlexRender cell={cell} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {actions.length > 0 && (
                <div className="flex flex-wrap gap-2 [&_a]:h-11 [&_button]:h-11">
                  {actions.map((cell) => (
                    <table.FlexRender key={cell.id} cell={cell} />
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-busy={busy || undefined} className={cn('w-full border-collapse', busyClass)}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="border-b border-line text-left text-[13px] text-muted">
              {group.headers.map((header) => {
                const meta = metaOf(header)
                return (
                  <th
                    key={header.id}
                    scope="col"
                    className={cn(
                      'px-3 py-2 font-medium whitespace-nowrap',
                      (meta.align === 'right' || meta.actions) && 'text-right',
                    )}
                  >
                    {meta.actions ? (
                      <span className="sr-only">{labelOf(header)}</span>
                    ) : header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="not-first:border-t not-first:border-line-soft">
              {(row.getAllCells() as Cell<Features, T, unknown>[]).map((cell) => {
                const meta = metaOf(cell)
                return (
                  <td
                    key={cell.id}
                    className={cn(
                      'px-3 py-2 text-[15px]',
                      meta.align === 'right' && 'num text-right whitespace-nowrap',
                      meta.actions && 'text-right',
                    )}
                  >
                    {meta.actions ? (
                      <div className="flex justify-end gap-2">
                        <table.FlexRender cell={cell} />
                      </div>
                    ) : (
                      <table.FlexRender cell={cell} />
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
