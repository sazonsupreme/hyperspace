import { Button } from '@hyperspace/ui/components/button'
import { ButtonGroup } from '@hyperspace/ui/components/button-group'
import { Input } from '@hyperspace/ui/components/input'
import { SearchIcon } from 'lucide-react'
import Link from 'next/link'

export interface QuickFilter {
  label: string
  href: string
  active: boolean
}

/** One way of showing the same records, such as a table or cards. */
export type ViewOption = QuickFilter

/**
 * Module: what sits above a table. A search box, a row of quick filters, a
 * switch between views and a count of what matched. The search is a plain form
 * and the rest are links, so everything a person chose is in the address.
 */
export function TableToolbar({
  action,
  query,
  placeholder = 'Search',
  keep = {},
  filters = [],
  filterLabel = 'Filter',
  views = [],
  summary,
}: {
  /** Where the search form goes: the list's own address. */
  action: string
  query: string
  placeholder?: string
  /** Parameters a search should keep, such as the filter in use. */
  keep?: Record<string, string | undefined>
  filters?: QuickFilter[]
  filterLabel?: string
  /** Ways to show the same records. Leave out when there is only one. */
  views?: ViewOption[]
  /** Such as "4 of 6 items". */
  summary?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-3" data-module="table-toolbar">
      <form action={action} method="get" role="search" className="flex items-center gap-2">
        {Object.entries(keep).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
        <label htmlFor="table-search" className="sr-only">
          {placeholder}
        </label>
        <Input id="table-search" name="q" type="search" defaultValue={query} placeholder={placeholder} className="w-64" />
        <Button type="submit" variant="outline">
          <SearchIcon aria-hidden="true" />
          Search
        </Button>
      </form>
      {filters.length ? (
        <nav aria-label={filterLabel} className="flex items-center gap-1">
          {filters.map((filter) => (
            <Button key={filter.label} size="sm" variant={filter.active ? 'secondary' : 'ghost'} aria-current={filter.active ? 'true' : undefined} render={<Link href={filter.href} />}>
              {filter.label}
            </Button>
          ))}
        </nav>
      ) : null}
      <div className="ml-auto flex items-center gap-4">
        {summary ? (
          <p className="text-sm text-muted-foreground" data-testid="list-summary">
            {summary}
          </p>
        ) : null}
        {views.length ? (
          <nav aria-label="View">
            <ButtonGroup>
              {views.map((view) => (
                <Button key={view.label} size="sm" variant={view.active ? 'default' : 'outline'} aria-current={view.active ? 'true' : undefined} render={<Link href={view.href} />}>
                  {view.label}
                </Button>
              ))}
            </ButtonGroup>
          </nav>
        ) : null}
      </div>
    </div>
  )
}
