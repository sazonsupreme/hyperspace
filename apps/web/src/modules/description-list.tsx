import type { ReactNode } from 'react'

export interface Described {
  label: string
  value: ReactNode
}

/** Module: the facts about one record, as label and value pairs. */
export function DescriptionList({ items }: { items: Described[] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2" data-module="description-list">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1">
          <dt className="eyebrow">{item.label}</dt>
          <dd className="text-sm">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
