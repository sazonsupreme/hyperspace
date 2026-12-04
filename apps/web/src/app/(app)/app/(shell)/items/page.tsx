import type { CatalogItem } from '@hyperspace/schema'
import type { Metadata } from 'next'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { listCatalogItems } from '@/data/catalog'
import { shown } from '@/display'
import { compareBy, first, hrefWith, matches, paginate, type SortDirection } from '@/list-query'
import { DataTable, type Column } from '@/modules/data-table'
import { PageHeader } from '@/modules/page-header'
import { PaginationBar } from '@/modules/pagination-bar'
import { StatusBadge, type Tone } from '@/modules/status-badge'
import { NoResults, TableEmpty, TableError } from '@/modules/table-states'
import { TableToolbar } from '@/modules/table-toolbar'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Items' }

/**
 * The example list page: the example partner's catalog, searched, filtered,
 * sorted and paged. It is assembled from modules and adds only what is its
 * own: which columns, which statuses, and what each status means.
 */
const PAGE_SIZES = [5, 10, 25] as const
const DEFAULT_SIZE = 5

const STATUSES = ['active', 'draft', 'retired'] as const
const STATUS: Record<CatalogItem['status'], { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'positive' },
  draft: { label: 'Draft', tone: 'neutral' },
  retired: { label: 'Retired', tone: 'info' },
}

const SORTS = {
  name: (item: CatalogItem) => shown(item.name),
  status: (item: CatalogItem) => item.status,
  version: (item: CatalogItem) => item.version,
  updated: (item: CatalogItem) => item.updatedAt,
} as const
type SortKey = keyof typeof SORTS
const isSortKey = (value: string | undefined): value is SortKey => value !== undefined && value in SORTS

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ItemsPage({ searchParams }: Props) {
  const access = await screenAccess('items')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const base = hrefFor(SCREENS.find((screen) => screen.id === 'items')!)
  const params = await searchParams
  const q = (first(params.q) ?? '').trim()
  const status = STATUSES.find((value) => value === first(params.status))
  const sortParam = first(params.sort)
  const sort: SortKey = isSortKey(sortParam) ? sortParam : 'name'
  const direction: SortDirection = first(params.dir) === 'desc' ? 'desc' : 'asc'
  const size = PAGE_SIZES.find((value) => value === Number(first(params.size))) ?? DEFAULT_SIZE
  // What the address carries. Defaults are left out, so the plain list has a plain address.
  const current = { q: q || undefined, status, sort: sort === 'name' ? undefined : sort, dir: direction === 'asc' ? undefined : direction, size: size === DEFAULT_SIZE ? undefined : String(size) }

  const header = <PageHeader eyebrow="Workspace" title="Items" description="The example catalog, read from the mock partner system." />

  const result = await listCatalogItems()
  if (!result.ok) {
    return (
      <>
        {header}
        <TableError title="The catalog is not answering" description="The partner system did not respond, so there is nothing to show. Nothing has been lost." retryHref={hrefWith(base, current)} />
      </>
    )
  }
  if (!result.items.length) {
    return (
      <>
        {header}
        <TableEmpty title="No items yet" description="The catalog is empty. Items appear here once the partner system has some." />
      </>
    )
  }

  const filtered = result.items.filter((item) => (!status || item.status === status) && (!q || matches(`${shown(item.name)} ${item.id}`, q))).sort(compareBy(SORTS[sort], direction))
  const page = paginate(filtered, Number(first(params.page)), size)

  const sortHref = (key: SortKey) => (next: SortDirection) => hrefWith(base, current, { sort: key === 'name' ? undefined : key, dir: next === 'asc' ? undefined : next })
  const columns: Column<CatalogItem>[] = [
    {
      key: 'name',
      header: 'Name',
      sortHref: sortHref('name'),
      cell: (item) => (
        <div className="flex flex-col">
          <span className="font-medium">{shown(item.name)}</span>
          <span className="font-mono text-xs text-muted-foreground">{item.id}</span>
        </div>
      ),
    },
    { key: 'status', header: 'Status', sortHref: sortHref('status'), cell: (item) => <StatusBadge {...STATUS[item.status]} /> },
    { key: 'version', header: 'Version', align: 'right', sortHref: sortHref('version'), cell: (item) => `v${item.version}` },
    { key: 'updated', header: 'Updated', sortHref: sortHref('updated'), cell: (item) => dateFormat.format(new Date(item.updatedAt)) },
  ]

  return (
    <>
      {header}
      <TableToolbar
        action={base}
        query={q}
        placeholder="Search items"
        keep={{ status, sort: current.sort, dir: current.dir, size: current.size }}
        filterLabel="Filter by status"
        filters={[
          { label: 'All', href: hrefWith(base, current, { status: undefined }), active: !status },
          ...STATUSES.map((value) => ({ label: STATUS[value].label, href: hrefWith(base, current, { status: value }), active: status === value })),
        ]}
        summary={`${filtered.length} of ${result.items.length} items`}
      />
      {filtered.length ? (
        <>
          <DataTable caption="Catalog items" columns={columns} rows={page.rows} rowKey={(item) => item.id} sort={{ key: sort, direction }} />
          <PaginationBar
            page={page}
            noun="items"
            hrefFor={(n) => hrefWith(base, current, { page: n > 1 ? String(n) : undefined })}
            sizes={PAGE_SIZES.map((value) => ({ size: value, href: hrefWith(base, current, { size: value === DEFAULT_SIZE ? undefined : String(value) }), active: size === value }))}
          />
        </>
      ) : (
        <NoResults clearHref={base} what="items" />
      )}
      {access.level === 'read' ? <p className="text-sm text-muted-foreground">Your role can read items and cannot change them.</p> : null}
    </>
  )
}
