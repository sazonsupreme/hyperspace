import type { ReactNode } from 'react'

/** Module: records as a grid of cards. The screen says how to draw one card; this lays them out. */
export function CardGrid<T>({ label, items, itemKey, render }: { /** Read by screen readers: what the grid lists. */ label: string; items: T[]; itemKey: (item: T) => string; render: (item: T) => ReactNode }) {
  return (
    <ul aria-label={label} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-module="card-grid">
      {items.map((item) => (
        <li key={itemKey(item)} data-row={itemKey(item)}>
          {render(item)}
        </li>
      ))}
    </ul>
  )
}
