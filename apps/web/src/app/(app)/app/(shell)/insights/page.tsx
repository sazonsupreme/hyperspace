import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@hyperspace/ui/components/empty'
import { EyeOffIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { listMembers } from '@/data/audience'
import { average, countBy, DIMENSION_LABELS, DIMENSIONS, engagementBy, hiddenFrom, joinedByMonth, SEGMENT, SEGMENTS, share, SIGNAL, signalShares, STRONG, toggled, type Dimension, type SignalKey } from '@/insights'
import { first, hrefWith } from '@/list-query'
import { BarChartCard } from '@/modules/bar-chart-card'
import { DashboardFilters } from '@/modules/dashboard-filters'
import { DashboardGrid } from '@/modules/dashboard-grid'
import { InsightToggles } from '@/modules/insight-toggles'
import { LineChartCard } from '@/modules/line-chart-card'
import { PageHeader } from '@/modules/page-header'
import { RankedList } from '@/modules/ranked-list'
import { StatRow } from '@/modules/stat-row'
import { TableEmpty, TableError } from '@/modules/table-states'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Insights' }

/**
 * The example dashboard: what the audience looks like, and which signals stand
 * out. Three things are in the address, so a view can be linked to: the
 * segment to look at, what to break the numbers down by, and which insights
 * are switched off.
 */
const INSIGHTS = [
  { key: 'numbers', label: 'Headline numbers' },
  { key: 'size', label: 'Audience size' },
  { key: 'engagement', label: 'Engagement' },
  { key: 'joined', label: 'New members' },
  { key: 'signals', label: 'Signals' },
] as const
const INSIGHT_KEYS = INSIGHTS.map((insight) => insight.key)

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function InsightsPage({ searchParams }: Props) {
  const access = await screenAccess('insights')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const base = hrefFor(SCREENS.find((screen) => screen.id === 'insights')!)
  const params = await searchParams
  const segment = SEGMENTS.find((value) => value === first(params.segment))
  const by: Dimension = DIMENSIONS.find((value) => value === first(params.by)) ?? 'segment'
  const hidden = hiddenFrom(first(params.hide), INSIGHT_KEYS)
  // What the address carries. Defaults are left out, so the plain view has a plain address.
  const current = { segment, by: by === 'segment' ? undefined : by, hide: hidden.join(',') || undefined }
  const shows = (key: (typeof INSIGHT_KEYS)[number]) => !hidden.includes(key)

  const header = <PageHeader eyebrow="Synthetic audience" title="Audience insights" description="Who is in the audience, how engaged they are, and which signals stand out. Switch an insight off to take it out of the view." />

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
        <TableEmpty title="No members yet" description="The audience is empty. Insights appear here once the insights system has members." />
      </>
    )
  }

  const everyone = result.members
  const members = segment ? everyone.filter((member) => member.segment === segment) : everyone
  const strong = (key: SignalKey) => members.filter((member) => member.signals.some((signal) => signal.key === key && signal.score >= STRONG)).length
  const scope = segment ? `${SEGMENT[segment].label} members` : 'All members'
  const dimension = DIMENSION_LABELS[by].toLowerCase()

  return (
    <>
      {header}
      <DashboardFilters
        groups={[
          {
            label: 'Segment',
            options: [{ label: 'All', href: hrefWith(base, current, { segment: undefined }), active: !segment }, ...SEGMENTS.map((value) => ({ label: SEGMENT[value].label, href: hrefWith(base, current, { segment: value }), active: segment === value }))],
          },
          {
            label: 'Break down by',
            options: DIMENSIONS.map((value) => ({ label: DIMENSION_LABELS[value], href: hrefWith(base, current, { by: value === 'segment' ? undefined : value }), active: by === value })),
          },
        ]}
      />
      <InsightToggles legend="Show" toggles={INSIGHTS.map(({ key, label }) => ({ key, label, on: shows(key), href: hrefWith(base, current, { hide: toggled(hidden, key, INSIGHT_KEYS) }) }))} />

      {shows('numbers') ? (
        <StatRow
          stats={[
            { label: 'Members', value: String(members.length), note: segment ? `${share(members.length, everyone.length)}% of the audience` : 'In the whole audience' },
            { label: 'Average engagement', value: String(average(members.map((member) => member.engagement))), note: 'Out of 100' },
            { label: 'Active this month', value: `${share(members.filter((member) => member.sessions30d > 0).length, members.length)}%`, note: 'At least one session in 30 days' },
            { label: 'At risk', value: String(strong('at-risk')), note: `Signal at ${STRONG} or above` },
          ]}
        />
      ) : null}

      {hidden.length === INSIGHT_KEYS.length ? (
        <Empty className="border" data-testid="all-hidden">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <EyeOffIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Every insight is switched off</EmptyTitle>
            <EmptyDescription>Switch one on above to see it here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : INSIGHT_KEYS.some((key) => key !== 'numbers' && shows(key)) ? (
        <DashboardGrid>
          {shows('size') ? <BarChartCard title={`Members by ${dimension}`} description={scope} measure="Members" rows={countBy(members, by)} /> : null}
          {shows('engagement') ? <BarChartCard title={`Engagement by ${dimension}`} description={`${scope}, average score out of 100`} measure="Average engagement" rows={engagementBy(members, by)} max={100} /> : null}
          {shows('joined') ? <LineChartCard title="New members by month" description={`${scope}, by the month they joined`} measure="Joined" rows={joinedByMonth(members)} /> : null}
          {shows('signals') ? (
            <RankedList
              title="Signals"
              description={`${scope}: the share who show each signal at ${STRONG} or above`}
              rows={signalShares(members).map((row) => ({ ...row, display: `${row.value}%`, note: SIGNAL[row.key as SignalKey].meaning }))}
            />
          ) : null}
        </DashboardGrid>
      ) : null}
    </>
  )
}
