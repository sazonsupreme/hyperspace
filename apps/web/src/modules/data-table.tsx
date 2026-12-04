import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@hyperspace/ui/components/table'
import { cn } from '@hyperspace/ui/lib/utils'
import type { ReactNode } from 'react'
import type { SortDirection } from '@/list-query'
import { SortableHeader } from './sortable-header'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  align?: 'left' | 'right'
  /** Give the address that sorts by this column; leave out for a column that does not sort. */
  sortHref?: (next: SortDirection) => string
}

/**
 * Module: records in rows and columns. It knows nothing about any one kind of
 * record: a screen hands it columns, each with how to draw its cell.
 * Sorting is by link, so the table needs no browser code.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  sort,
}: {
  /** Read by screen readers: what the table lists. */
  caption: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  sort?: { key: string; direction: SortDirection }
}) {
  return (
    <div className="overflow-hidden rounded-lg border" data-module="data-table">
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column) => {
              const direction = sort?.key === column.key ? sort.direction : undefined
              return (
                <TableHead
                  key={column.key}
                  scope="col"
                  className={cn(column.align === 'right' && 'text-right')}
                  aria-sort={!column.sortHref ? undefined : direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}
                >
                  {column.sortHref ? <SortableHeader label={column.header} href={column.sortHref(direction === 'asc' ? 'desc' : 'asc')} direction={direction} /> : column.header}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)} data-row={rowKey(row)}>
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
