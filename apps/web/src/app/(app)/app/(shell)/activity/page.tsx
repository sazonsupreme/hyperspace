import type { ActivityEvent, ActivityQuery } from '@hyperspace/schema'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@hyperspace/ui/components/empty'
import { BookmarkIcon, EyeIcon, EyeOffIcon, MailOpenIcon, MousePointerClickIcon, SearchIcon, Share2Icon, type LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { count, DAYS, EVENT, EVENT_TYPES, groupLabel, type EventType } from '@/activity'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { runActivityQuery } from '@/data/activity'
import { listMembers } from '@/data/audience'
import { shown } from '@/display'
import { CHANNEL, hiddenFrom, INTEREST, SEGMENT, SEGMENTS, toggled } from '@/insights'
import { first, hrefWith } from '@/list-query'
import { ActivityFeed } from '@/modules/activity-feed'
import { BarChartCard } from '@/modules/bar-chart-card'
import { DashboardFilters } from '@/modules/dashboard-filters'
import { DashboardGrid } from '@/modules/dashboard-grid'
import { InsightToggles } from '@/modules/insight-toggles'
import { LineChartCard } from '@/modules/line-chart-card'
import { PageHeader } from '@/modules/page-header'
import { PaginationBar } from '@/modules/pagination-bar'
import { StatRow } from '@/modules/stat-row'
import { TableEmpty, TableError } from '@/modules/table-states'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Activity' }

/**
 * The example activity view: what members have been doing. The period, the
 * segment and the kinds of event that are switched off are in the address.
 * The events are counted by the partner; this page only ever holds one page
 * of them.
 */
const PAGE_SIZE = 12
const ICON: Record<EventType, LucideIcon> = { visit: MousePointerClickIcon, view: EyeIcon, search: SearchIcon, save: BookmarkIcon, share: Share2Icon, 'message-open': MailOpenIcon }
const timeFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' })

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ActivityPage({ searchParams }: Props) {
  const access = await screenAccess('activity')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const base = hrefFor(SCREENS.find((screen) => screen.id === 'activity')!)
  const params = await searchParams
  const days = DAYS.find((value) => value === Number(first(params.days))) ?? 30
  const segment = SEGMENTS.find((value) => value === first(params.segment))
  const off = hiddenFrom(first(params.off), EVENT_TYPES) as EventType[]
  const types = EVENT_TYPES.filter((type) => !off.includes(type))
  const pageNumber = Math.max(1, Math.floor(Number(first(params.page))) || 1)
  // What the address carries. Defaults are left out, so the plain view has a plain address.
  const current = { days: days === 30 ? undefined : String(days), segment, off: off.join(',') || undefined }

  const header = <PageHeader eyebrow="Synthetic audience" title="Activity" description="What members have been doing: when, where and what kind of thing. The sample data ends on Jan 1, 2026, and every period counts back from there." />
  const controls = (
    <>
      <DashboardFilters
        groups={[
          { label: 'Period', options: DAYS.map((value) => ({ label: `${value} days`, href: hrefWith(base, current, { days: value === 30 ? undefined : String(value) }), active: days === value })) },
          {
            label: 'Segment',
            options: [{ label: 'All', href: hrefWith(base, current, { segment: undefined }), active: !segment }, ...SEGMENTS.map((value) => ({ label: SEGMENT[value].label, href: hrefWith(base, current, { segment: value }), active: segment === value }))],
          },
        ]}
      />
      <InsightToggles legend="Count" toggles={EVENT_TYPES.map((type) => ({ key: type, label: EVENT[type].label, on: !off.includes(type), href: hrefWith(base, current, { off: toggled(off, type, EVENT_TYPES) }) }))} />
    </>
  )

  if (!types.length) {
    return (
      <>
        {header}
        {controls}
        <Empty className="border" data-testid="all-hidden">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <EyeOffIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Every kind of event is switched off</EmptyTitle>
            <EmptyDescription>Switch one on above to see it here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </>
    )
  }

  const filters: Pick<ActivityQuery, 'days' | 'types' | 'segment'> = { days, ...(off.length ? { types } : {}), ...(segment ? { segment } : {}) }
  const [byDay, byType, audience] = await Promise.all([
    runActivityQuery({ ...filters, measure: 'events', groupBy: 'day', sample: { size: PAGE_SIZE, offset: (pageNumber - 1) * PAGE_SIZE } }),
    runActivityQuery({ ...filters, measure: 'events', groupBy: 'type' }),
    listMembers(),
  ])
  if (!byDay.ok || !byType.ok) {
    return (
      <>
        {header}
        <TableError title="The audience is not answering" description="The insights system did not respond, so there is nothing to show. Nothing has been lost." retryHref={hrefWith(base, current)} />
      </>
    )
  }
  const { result } = byDay
  if (!result.scanned) {
    return (
      <>
        {header}
        <TableEmpty title="No activity yet" description="The insights system has no events. Activity appears here once members start doing things." />
      </>
    )
  }

  const names = new Map((audience.ok ? audience.members : []).map((member) => [member.id, shown(member.name)]))
  const busiest = result.groups.reduce((top, group) => (group.value > top.value ? group : top), { key: '', value: 0 })
  const pageCount = Math.max(1, Math.ceil(result.matched / PAGE_SIZE))
  const offset = (Math.min(pageNumber, pageCount) - 1) * PAGE_SIZE
  const scope = `${segment ? `${SEGMENT[segment].label} members` : 'All members'}, last ${days} days`
  const members = hrefFor(SCREENS.find((screen) => screen.id === 'members')!)

  const entry = (event: ActivityEvent) => {
    const Icon = ICON[event.type]
    const name = names.get(event.memberId)
    return {
      key: event.id,
      icon: <Icon aria-hidden="true" />,
      title: (
        <>
          <Link href={`${members}/${event.memberId}`} className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
            {name ?? event.memberId}
          </Link>{' '}
          <span className="font-normal">{EVENT[event.type].did}</span>
        </>
      ),
      detail: `${INTEREST[event.topic]} · ${CHANNEL[event.channel]}`,
      time: timeFormat.format(new Date(event.occurredAt)),
    }
  }

  return (
    <>
      {header}
      {controls}
      <StatRow
        stats={[
          { label: 'Events', value: count(result.matched), note: `Of ${count(result.scanned)} on record` },
          { label: 'Active members', value: count(result.members), note: 'With at least one of these events' },
          { label: 'Events per member', value: count(result.members ? Math.round((result.matched / result.members) * 10) / 10 : 0), note: 'Among those active' },
          { label: 'Busiest day', value: busiest.key ? groupLabel('day', busiest.key) : 'None', note: busiest.key ? `${count(busiest.value)} events` : 'Nothing matched' },
        ]}
      />
      <DashboardGrid>
        <LineChartCard title="Events by day" description={scope} measure="Events" rows={result.groups.map((group) => ({ label: groupLabel('day', group.key), value: group.value }))} />
        <BarChartCard title="Events by kind" description={scope} measure="Events" rows={byType.result.groups.map((group) => ({ label: groupLabel('type', group.key), value: group.value }))} />
      </DashboardGrid>

      <section aria-labelledby="feed-title" className="flex flex-col gap-3">
        <h2 id="feed-title" className="eyebrow">
          Latest first
        </h2>
        {result.sample.length ? (
          <>
            <ActivityFeed label="Activity, newest first" entries={result.sample.map(entry)} />
            <PaginationBar
              page={{ page: Math.min(pageNumber, pageCount), pageCount, total: result.matched, from: offset + 1, to: offset + result.sample.length }}
              noun="events"
              hrefFor={(n) => hrefWith(base, current, { page: n > 1 ? String(n) : undefined })}
            />
          </>
        ) : (
          <TableEmpty title="Nothing matched" description="No events of these kinds, for this segment, in this period." />
        )}
      </section>
    </>
  )
}
