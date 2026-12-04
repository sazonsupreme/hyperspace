/**
 * Helpers for a list screen whose search, filter, sort and page live in the
 * address, so a view can be linked to, reloaded and sent to someone else.
 * Pure, so the page and the tests share them.
 */
export type SortDirection = 'asc' | 'desc'

export interface ListPage<T> {
  rows: T[]
  total: number
  page: number
  pageCount: number
  /** The position of the first and last row shown, counted from 1. Both are 0 when there is nothing. */
  from: number
  to: number
}

/** A search parameter can repeat. The first value is the one that counts. */
export const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value)

/** True when every word of the query appears somewhere in the text, whatever the case. */
export function matches(text: string, query: string): boolean {
  const haystack = text.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function compareBy<T>(get: (row: T) => string | number, direction: SortDirection): (a: T, b: T) => number {
  const sign = direction === 'asc' ? 1 : -1
  return (a, b) => {
    const x = get(a)
    const y = get(b)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true })
    return order * sign
  }
}

/** One page of rows. A page past the end shows the last page, never an empty one. */
export function paginate<T>(rows: T[], page: number, pageSize: number): ListPage<T> {
  const total = rows.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount)
  const start = (current - 1) * pageSize
  const shown = rows.slice(start, start + pageSize)
  return { rows: shown, total, page: current, pageCount, from: total ? start + 1 : 0, to: start + shown.length }
}

/** The address of the same list with some parameters changed. An undefined or empty value drops the parameter. */
export function hrefWith(base: string, current: Record<string, string | undefined>, changes: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...current, ...changes })) if (value) params.set(key, value)
  const query = params.toString()
  return query ? `${base}?${query}` : base
}
