import type { ActivityEvent, ActivityQuery } from '@hyperspace/schema'
import type { Metadata } from 'next'
import Link from 'next/link'
import { count, DAYS, EVENT, GROUP, GROUPS, groupLabel, LEVELS, MEASURE, MEASURES, MODEL_KEYS, modelsFrom, modelsParam, statement, withModel, type GroupBy } from '@/activity'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { runActivityQuery } from '@/data/activity'
import { listMembers } from '@/data/audience'
import { shown } from '@/display'
import { CHANNEL, INTEREST, SEGMENT, SEGMENTS, share, SIGNAL } from '@/insights'
import { first, hrefWith } from '@/list-query'
import { BarChartCard } from '@/modules/bar-chart-card'
import { DashboardFilters } from '@/modules/dashboard-filters'
import { DashboardGrid } from '@/modules/dashboard-grid'
import { DataTable, type Column } from '@/modules/data-table'
import { LineChartCard } from '@/modules/line-chart-card'
import { ModelFilters } from '@/modules/model-filters'
import { PageHeader } from '@/modules/page-header'
import { QueryStatement } from '@/modules/query-statement'
import { StatRow } from '@/modules/stat-row'
import { SuggestedPrompts } from '@/modules/suggested-prompts'
import { NoResults, TableEmpty, TableError } from '@/modules/table-states'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Data visualization' }

/**
 * The example query workbench: a large set of rows, a question formed from a
 * few choices, and models put to work as filters. The whole question is in the
 * address, so it can be linked to. The partner does the counting; this page
 * holds only the answer and a handful of sample rows.
 */
const SAMPLE_SIZE = 8
const timeFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' })

type Group = { key: string; label: string; value: number; share: number }
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ExplorePage({ searchParams }: Props) {
  const access = await screenAccess('explore')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const base = hrefFor(SCREENS.find((screen) => screen.id === 'explore')!)
  const params = await searchParams
  const measure = MEASURES.find((value) => value === first(params.count)) ?? 'events'
  const groupBy: GroupBy = GROUPS.find((value) => value === first(params.by)) ?? 'type'
  const days = DAYS.find((value) => value === Number(first(params.days))) ?? 30
  const segment = SEGMENTS.find((value) => value === first(params.segment))
  const models = modelsFrom(first(params.models))
  // What the address carries. Defaults are left out, so the plain question has a plain address.
  const current = {
    count: measure === 'events' ? undefined : measure,
    by: groupBy === 'type' ? undefined : groupBy,
    days: days === 30 ? undefined : String(days),
    segment,
    models: modelsParam(models),
  }

  const query: ActivityQuery = { days, measure, groupBy, ...(segment ? { segment } : {}), ...(models.length ? { models } : {}), sample: { size: SAMPLE_SIZE, offset: 0 } }

  const header = (
    <PageHeader
      eyebrow="Explore"
      title="Data visualization"
      description="Ask a question of the activity data. Choose what to count and how to split it, then put models to work to keep only the members they score highly."
    />
  )
  const builder = (
    <>
      <SuggestedPrompts
        legend="Start from a question"
        prompts={[
          { label: 'What are members who may be at risk still doing?', href: hrefWith(base, {}, { models: 'at-risk:40' }) },
          { label: 'Where do deal seekers who prefer mobile live?', href: hrefWith(base, {}, { count: 'members', by: 'region', models: 'prefers-mobile:60,deal-seeker:40' }) },
          { label: 'How busy were new members each day this week?', href: hrefWith(base, {}, { by: 'day', days: '7', segment: 'new' }) },
          { label: 'Which topics hold members most likely to return?', href: hrefWith(base, {}, { count: 'events-per-member', by: 'topic', models: 'likely-to-return:80' }) },
        ]}
      />
      <DashboardFilters
        groups={[
          { label: 'Count', options: MEASURES.map((value) => ({ label: MEASURE[value].label, href: hrefWith(base, current, { count: value === 'events' ? undefined : value }), active: measure === value })) },
          { label: 'Split by', options: GROUPS.map((value) => ({ label: GROUP[value].label, href: hrefWith(base, current, { by: value === 'type' ? undefined : value }), active: groupBy === value })) },
          { label: 'Period', options: DAYS.map((value) => ({ label: `${value} days`, href: hrefWith(base, current, { days: value === 30 ? undefined : String(value) }), active: days === value })) },
          {
            label: 'Segment',
            options: [{ label: 'All', href: hrefWith(base, current, { segment: undefined }), active: !segment }, ...SEGMENTS.map((value) => ({ label: SEGMENT[value].label, href: hrefWith(base, current, { segment: value }), active: segment === value }))],
          },
        ]}
      />
    </>
  )
  const modelFilters = (
    <ModelFilters
      title="Models"
      description="Each model scores every member from 0 to 100. Set a level to keep only the members it scores at or above it. Models stack: a member must pass every one that is on."
      models={MODEL_KEYS.map((key) => {
        const level = models.find((model) => model.key === key)?.min
        return {
          key,
          label: SIGNAL[key].label,
          meaning: SIGNAL[key].meaning,
          levels: [
            { label: 'Off', href: hrefWith(base, current, { models: modelsParam(withModel(models, key, undefined)) }), active: level === undefined },
            ...LEVELS.map((min) => ({ label: `${min}+`, href: hrefWith(base, current, { models: modelsParam(withModel(models, key, min)) }), active: level === min })),
          ],
        }
      })}
    />
  )

  const [answer, audience] = await Promise.all([runActivityQuery(query), listMembers()])
  if (!answer.ok) {
    return (
      <>
        {header}
        <TableError title="The data is not answering" description="The insights system did not respond, so the question could not be asked. Nothing has been lost." retryHref={hrefWith(base, current)} />
      </>
    )
  }
  const { result } = answer
  if (!result.scanned) {
    return (
      <>
        {header}
        <TableEmpty title="No data yet" description="The insights system has no events to ask about." />
      </>
    )
  }

  const total = result.groups.reduce((sum, group) => sum + group.value, 0)
  const groups: Group[] = result.groups.map((group) => ({ key: group.key, label: groupLabel(groupBy, group.key), value: group.value, share: share(group.value, total) }))
  const names = new Map((audience.ok ? audience.members : []).map((member) => [member.id, shown(member.name)]))
  const members = hrefFor(SCREENS.find((screen) => screen.id === 'members')!)
  const title = `${MEASURE[measure].label} by ${GROUP[groupBy].label.toLowerCase()}`
  const scope = [segment ? `${SEGMENT[segment].label} members` : 'All members', ...models.map((model) => `${SIGNAL[model.key].label} ${model.min}+`), `last ${days} days`].join(', ')
  const rows = groups.map((group) => ({ label: group.label, value: group.value }))

  const groupColumns: Column<Group>[] = [
    { key: 'group', header: GROUP[groupBy].label, cell: (group) => group.label },
    { key: 'value', header: MEASURE[measure].column, align: 'right', cell: (group) => count(group.value) },
    // A share only means something for a count that adds up.
    ...(measure === 'events' ? [{ key: 'share', header: 'Share', align: 'right' as const, cell: (group: Group) => `${group.share}%` }] : []),
  ]
  const sampleColumns: Column<ActivityEvent>[] = [
    { key: 'when', header: 'When', cell: (event) => <span className="font-mono text-xs">{timeFormat.format(new Date(event.occurredAt))}</span> },
    {
      key: 'member',
      header: 'Member',
      cell: (event) => (
        <Link href={`${members}/${event.memberId}`} className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
          {names.get(event.memberId) ?? event.memberId}
        </Link>
      ),
    },
    { key: 'type', header: 'Event', cell: (event) => groupLabel('type', event.type) },
    { key: 'channel', header: 'Channel', cell: (event) => CHANNEL[event.channel] },
    { key: 'topic', header: 'Topic', cell: (event) => INTEREST[event.topic] },
    { key: 'id', header: 'Row ID', cell: (event) => <span className="font-mono text-xs text-muted-foreground">{event.id}</span> },
  ]

  return (
    <>
      {header}
      {builder}
      <DashboardGrid>
        {modelFilters}
        <QueryStatement
          title="The query"
          description="What your choices add up to, written out. It updates as you choose."
          statement={statement(query)}
          facts={[`Scanned ${count(result.scanned)} rows`, `Matched ${count(result.matched)}`, `${count(result.members)} members`, `${result.tookMs} ms`]}
        />
      </DashboardGrid>

      <StatRow
        label="The answer in numbers"
        stats={[
          { label: 'Rows scanned', value: count(result.scanned), note: 'Every event on record' },
          { label: 'Rows matched', value: count(result.matched), note: `${share(result.matched, result.scanned)}% of what was scanned` },
          { label: 'Members matched', value: count(result.members), note: models.length ? `Passing ${models.length === 1 ? 'the model' : `all ${models.length} models`}` : 'With at least one matching event' },
          { label: 'Groups', value: count(groups.length), note: `One per ${GROUP[groupBy].label.toLowerCase()}` },
        ]}
      />

      {result.matched ? (
        <>
          <DashboardGrid>
            {groupBy === 'day' ? <LineChartCard title={title} description={scope} measure={MEASURE[measure].column} rows={rows} /> : <BarChartCard title={title} description={scope} measure={MEASURE[measure].column} rows={rows} />}
            <section aria-labelledby="groups-title" className="flex flex-col gap-3">
              <h2 id="groups-title" className="eyebrow">
                The same answer as a table
              </h2>
              <DataTable caption={title} columns={groupColumns} rows={groupBy === 'day' ? groups.slice(-10) : groups} rowKey={(group) => group.key} />
              {groupBy === 'day' && groups.length > 10 ? <p className="text-sm text-muted-foreground">The last 10 of {groups.length} days. The chart shows them all.</p> : null}
            </section>
          </DashboardGrid>
          <section aria-labelledby="sample-title" className="flex flex-col gap-3">
            <h2 id="sample-title" className="eyebrow">
              Sample of matching rows, newest first
            </h2>
            <DataTable caption="Sample of matching rows" columns={sampleColumns} rows={result.sample} rowKey={(event) => event.id} />
            <p className="text-sm text-muted-foreground">
              {count(result.sample.length)} of {count(result.matched)} matching rows. The rest stay with the insights system.
            </p>
          </section>
        </>
      ) : (
        <NoResults clearHref={base} what="rows" />
      )}
    </>
  )
}
