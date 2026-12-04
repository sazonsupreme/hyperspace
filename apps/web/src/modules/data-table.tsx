import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@hyperspace/ui/components/table'
import { cn } from '@hyperspace/ui/lib/utils'
import type { ReactNode } from 'react'
import type { SortDirection } from '@/list-query'
import { SelectAllCheckbox, SelectRowCheckbox } from './row-selection'
import { SortableHeader } from './sortable-header'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  align?: 'left' | 'right'
  /** Keeps the heading for screen readers and hides it on screen, for a column of actions. */
  headerHidden?: boolean
  /** Give the address that sorts by this column; leave out for a column that does not sort. */
  sortHref?: (next: SortDirection) => string
}

/**
 * Module: records in rows and columns. It knows nothing about any one kind of
 * record: a screen hands it columns, each with how to draw its cell.
 * Sorting is by link, so the table needs no browser code.
 *
 * Give it `selection` and each row gets a tick box, with one in the heading
 * for all of them. The table and its `BulkActionBar` then need a
 * `SelectionProvider` around them.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  sort,
  selection,
}: {
  /** Read by screen readers: what the table lists. */
  caption: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  sort?: { key: string; direction: SortDirection }
  /** Turns on row selection. `label` names a row for screen readers, such as its title. */
  selection?: { label: (row: T) => string }
}) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card" data-module="data-table">
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {selection ? (
              <TableHead scope="col" className="w-10">
                <SelectAllCheckbox ids={rows.map(rowKey)} label="Select every row on this page" />
              </TableHead>
            ) : null}
            {columns.map((column) => {
              const direction = sort?.key === column.key ? sort.direction : undefined
              return (
                <TableHead
                  key={column.key}
                  scope="col"
                  className={cn(column.align === 'right' && 'text-right')}
                  aria-sort={!column.sortHref ? undefined : direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}
                >
                  {column.sortHref ? <SortableHeader label={column.header} href={column.sortHref(direction === 'asc' ? 'desc' : 'asc')} direction={direction} /> : column.headerHidden ? <span className="sr-only">{column.header}</span> : column.header}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)} data-row={rowKey(row)}>
              {selection ? (
                <TableCell className="w-10">
                  <SelectRowCheckbox id={rowKey(row)} label={`Select ${selection.label(row)}`} />
                </TableCell>
              ) : null}
              {columns.map((column) => (
                <TableCell key={column.key} className={cn(column.align === 'right' && 'text-right tabular-nums')}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
