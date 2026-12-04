import type { Member } from '@hyperspace/schema'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { Progress, ProgressLabel } from '@hyperspace/ui/components/progress'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { listMembers } from '@/data/audience'
import { shown } from '@/display'
import { CHANNEL, REGION, SEGMENT, SEGMENTS } from '@/insights'
import { compareBy, first, hrefWith, matches, paginate, type SortDirection } from '@/list-query'
import { BulkActionBar, CopySelected } from '@/modules/bulk-action-bar'
import { CardGrid } from '@/modules/card-grid'
import { DataTable, type Column } from '@/modules/data-table'
import { PageHeader } from '@/modules/page-header'
import { PaginationBar } from '@/modules/pagination-bar'
import { RowActions } from '@/modules/row-actions'
import { SelectionProvider } from '@/modules/row-selection'
import { StatusBadge } from '@/modules/status-badge'
import { NoResults, TableEmpty, TableError } from '@/modules/table-states'
import { TableToolbar } from '@/modules/table-toolbar'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Members' }

/**
 * The example audience list: every member, searched, filtered by segment,
 * sorted and paged, as a table or as cards. Rows can be ticked and acted on
 * together, and each one opens the member's profile.
 */
const PAGE_SIZES = [10, 25, 50] as const
const DEFAULT_SIZE = 10

const SORTS = {
  name: (member: Member) => shown(member.name),
  segment: (member: Member) => SEGMENTS.indexOf(member.segment),
  region: (member: Member) => member.region,
  engagement: (member: Member) => member.engagement,
  active: (member: Member) => member.lastActiveAt,
} as const
type SortKey = keyof typeof SORTS
const isSortKey = (value: string | undefined): value is SortKey => value !== undefined && value in SORTS

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function MembersPage({ searchParams }: Props) {
  const access = await screenAccess('members')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const base = hrefFor(SCREENS.find((screen) => screen.id === 'members')!)
  const params = await searchParams
  const q = (first(params.q) ?? '').trim()
  const segment = SEGMENTS.find((value) => value === first(params.segment))
  const sortParam = first(params.sort)
  const sort: SortKey = isSortKey(sortParam) ? sortParam : 'name'
  const direction: SortDirection = first(params.dir) === 'desc' ? 'desc' : 'asc'
  const size = PAGE_SIZES.find((value) => value === Number(first(params.size))) ?? DEFAULT_SIZE
  const view = first(params.view) === 'cards' ? 'cards' : 'table'
  // What the address carries. Defaults are left out, so the plain list has a plain address.
  const current = {
    q: q || undefined,
    segment,
    sort: sort === 'name' ? undefined : sort,
    dir: direction === 'asc' ? undefined : direction,
    size: size === DEFAULT_SIZE ? undefined : String(size),
    view: view === 'table' ? undefined : view,
  }

  const header = <PageHeader eyebrow="Synthetic audience" title="Members" description="Everyone in the example audience, read from the mock insights system. Open a member to see what is known about them." />

  const result = await listMembers()
  if (!result.ok) {
    return (
      <>
        {header}
        <TableError title="The audience is not answering" description="The insights system did not respond, so there is nothing to show. Nothing has been lost." retryHref={hrefWith(base, current)} />
      </>
    )
  }
  if (!result.members.length) {
    return (
      <>
        {header}
        <TableEmpty title="No members yet" description="The audience is empty. Members appear here once the insights system has some." />
      </>
    )
  }

  const filtered = result.members.filter((member) => (!segment || member.segment === segment) && (!q || matches(`${shown(member.name)} ${member.email} ${member.id}`, q))).sort(compareBy(SORTS[sort], direction))
  const page = paginate(filtered, Number(first(params.page)), size)
  const profile = (member: Member) => `${base}/${member.id}`

  const sortHref = (key: SortKey) => (next: SortDirection) => hrefWith(base, current, { sort: key === 'name' ? undefined : key, dir: next === 'asc' ? undefined : next })
  const columns: Column<Member>[] = [
    {
      key: 'name',
      header: 'Member',
      sortHref: sortHref('name'),
      cell: (member) => (
        <div className="flex flex-col">
          <Link href={profile(member)} className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
            {shown(member.name)}
          </Link>
          <span className="font-mono text-xs text-muted-foreground">{member.email}</span>
        </div>
      ),
    },
    { key: 'segment', header: 'Segment', sortHref: sortHref('segment'), cell: (member) => <StatusBadge {...SEGMENT[member.segment]} /> },
    { key: 'region', header: 'Region', sortHref: sortHref('region'), cell: (member) => REGION[member.region] },
    { key: 'channel', header: 'Channel', cell: (member) => CHANNEL[member.channel] },
    {
      key: 'engagement',
      header: 'Engagement',
      sortHref: sortHref('engagement'),
      cell: (member) => (
        <Progress value={member.engagement} className="w-32 flex-nowrap items-center gap-2">
          <ProgressLabel className="sr-only">Engagement</ProgressLabel>
          <span className="w-7 text-right font-mono text-xs tabular-nums">{member.engagement}</span>
        </Progress>
      ),
    },
    { key: 'active', header: 'Last active', sortHref: sortHref('active'), cell: (member) => dateFormat.format(new Date(member.lastActiveAt)) },
    { key: 'actions', header: 'Actions', headerHidden: true, align: 'right', cell: (member) => <RowActions label={`Actions for ${shown(member.name)}`} actions={[{ label: 'Open profile', href: profile(member) }]} /> },
  ]

  return (
    <SelectionProvider>
      {header}
      <TableToolbar
        action={base}
        query={q}
        placeholder="Search members"
        keep={{ segment, sort: current.sort, dir: current.dir, size: current.size, view: current.view }}
        filterLabel="Filter by segment"
        filters={[
          { label: 'All', href: hrefWith(base, current, { segment: undefined }), active: !segment },
          ...SEGMENTS.map((value) => ({ label: SEGMENT[value].label, href: hrefWith(base, current, { segment: value }), active: segment === value })),
        ]}
        views={[
          { label: 'Table', href: hrefWith(base, current, { view: undefined }), active: view === 'table' },
          { label: 'Cards', href: hrefWith(base, current, { view: 'cards' }), active: view === 'cards' },
        ]}
        summary={`${filtered.length} of ${result.members.length} members`}
      />
      {filtered.length ? (
        <>
          {view === 'table' ? (
            <>
              <BulkActionBar noun="members">
                <CopySelected label="Copy email addresses" what="email addresses" valueById={Object.fromEntries(result.members.map((member) => [member.id, member.email]))} />
              </BulkActionBar>
              <DataTable caption="Members of the audience" columns={columns} rows={page.rows} rowKey={(member) => member.id} sort={{ key: sort, direction }} selection={{ label: (member) => shown(member.name) }} />
            </>
          ) : (
            <CardGrid
              label="Members of the audience"
              items={page.rows}
              itemKey={(member) => member.id}
              render={(member) => (
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle>
                      <Link href={profile(member)} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                        {shown(member.name)}
                      </Link>
                    </CardTitle>
                    <CardDescription className="font-mono text-xs">{member.email}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge {...SEGMENT[member.segment]} />
                      <span className="text-sm text-muted-foreground">
                        {REGION[member.region]} · {CHANNEL[member.channel]}
                      </span>
                    </div>
                    <Progress value={member.engagement} className="gap-x-3 gap-y-2">
                      <ProgressLabel className="font-mono text-[0.6875rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">Engagement</ProgressLabel>
                      <span className="ml-auto font-mono text-xs tabular-nums">{member.engagement}</span>
                    </Progress>
                  </CardContent>
                </Card>
              )}
            />
          )}
          <PaginationBar
            page={page}
            noun="members"
            hrefFor={(n) => hrefWith(base, current, { page: n > 1 ? String(n) : undefined })}
            sizes={PAGE_SIZES.map((value) => ({ size: value, href: hrefWith(base, current, { size: value === DEFAULT_SIZE ? undefined : String(value) }), active: size === value }))}
          />
        </>
      ) : (
        <NoResults clearHref={base} what="members" />
      )}
    </SelectionProvider>
  )
}
