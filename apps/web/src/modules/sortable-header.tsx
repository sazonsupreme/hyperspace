import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react'
import Link from 'next/link'
import type { SortDirection } from '@/list-query'

/** Module: a column heading that sorts. A link, so the order lives in the address. */
export function SortableHeader({ label, href, direction }: { label: string; href: string; direction?: SortDirection }) {
  const Icon = direction === 'asc' ? ArrowUpIcon : direction === 'desc' ? ArrowDownIcon : ChevronsUpDownIcon
  return (
    <Link href={href} className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50" data-sort={direction ?? 'none'}>
      {label}
      <Icon className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{direction === 'asc' ? ', sorted ascending. Sort descending' : direction === 'desc' ? ', sorted descending. Sort ascending' : ', sort ascending'}</span>
    </Link>
  )
}
