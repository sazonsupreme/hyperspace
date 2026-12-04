import { Badge } from '@hyperspace/ui/components/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { getMember } from '@/data/audience'
import { shown } from '@/display'
import { CHANNEL, hiddenFrom, INTEREST, REGION, SEGMENT, SIGNAL, STRONG, toggled } from '@/insights'
import { first, hrefWith } from '@/list-query'
import { DashboardGrid } from '@/modules/dashboard-grid'
import { DescriptionList } from '@/modules/description-list'
import { InsightToggles } from '@/modules/insight-toggles'
import { RankedList } from '@/modules/ranked-list'
import { RecordHeader } from '@/modules/record-header'
import { StatRow } from '@/modules/stat-row'
import { StatusBadge } from '@/modules/status-badge'
import { TableError } from '@/modules/table-states'
import { hrefFor, SCREENS } from '@/navigation/registry'

export const metadata: Metadata = { title: 'Member' }

/**
 * The example record page: one member, with what is known about them and the
 * signals worked out about them. Each part can be switched off, and what is
 * off is kept in the address.
 */
const PARTS = [
  { key: 'numbers', label: 'Headline numbers' },
  { key: 'signals', label: 'Signals' },
  { key: 'details', label: 'Details' },
  { key: 'interests', label: 'Interests' },
] as const
const PART_KEYS = PARTS.map((part) => part.key)

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function MemberPage({ params, searchParams }: Props) {
  const access = await screenAccess('members')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  const list = hrefFor(SCREENS.find((screen) => screen.id === 'members')!)
  const { id } = await params
  const base = `${list}/${id}`
  const hidden = hiddenFrom(first((await searchParams).hide), PART_KEYS)
  const current = { hide: hidden.join(',') || undefined }
  const shows = (key: (typeof PART_KEYS)[number]) => !hidden.includes(key)
  const back = { href: list, label: 'All members' }

  const result = await getMember(id)
  if (!result.ok) {
    if (result.reason === 'not-found') notFound()
    return (
      <>
        <RecordHeader back={back} eyebrow="Member" title="This member could not be loaded" />
        <TableError title="The audience is not answering" description="The insights system did not respond, so there is nothing to show. Nothing has been lost." retryHref={hrefWith(base, current)} />
      </>
    )
  }

  const { member } = result
  const signals = [...member.signals].sort((a, b) => b.score - a.score)
  const strongest = signals[0]

  return (
    <>
      <RecordHeader back={back} eyebrow="Member" title={shown(member.name)} status={<StatusBadge {...SEGMENT[member.segment]} />} facts={[member.id, member.email]} />
      <InsightToggles legend="Show" toggles={PARTS.map(({ key, label }) => ({ key, label, on: shows(key), href: hrefWith(base, current, { hide: toggled(hidden, key, PART_KEYS) }) }))} />

      {shows('numbers') ? (
        <StatRow
          stats={[
            { label: 'Engagement', value: String(member.engagement), note: 'Out of 100' },
            { label: 'Sessions', value: String(member.sessions30d), note: 'In the last 30 days' },
            { label: 'Strong signals', value: String(signals.filter((signal) => signal.score >= STRONG).length), note: `At ${STRONG} or above, of ${signals.length}` },
            { label: 'Strongest signal', value: strongest ? String(strongest.score) : 'None', note: strongest ? SIGNAL[strongest.key].label : 'No signals yet' },
          ]}
        />
      ) : null}

      <DashboardGrid>
        {shows('signals') ? (
          <RankedList
            title="Signals"
            description="What has been worked out about this member, strongest first."
            rows={signals.map((signal) => ({ key: signal.key, label: SIGNAL[signal.key].label, value: signal.score, display: `${signal.score} of 100`, note: SIGNAL[signal.key].meaning }))}
          />
        ) : null}
        {shows('details') ? (
          <Card data-testid="member-details">
            <CardHeader>
              <CardTitle>Details</CardTitle>
              <CardDescription>What is known about this member.</CardDescription>
            </CardHeader>
            <CardContent>
              <DescriptionList
                items={[
                  { label: 'Segment', value: SEGMENT[member.segment].label },
                  { label: 'Region', value: REGION[member.region] },
                  { label: 'Main channel', value: CHANNEL[member.channel] },
                  { label: 'Joined', value: dateFormat.format(new Date(`${member.joinedOn}T00:00:00Z`)) },
                  { label: 'Last active', value: dateFormat.format(new Date(member.lastActiveAt)) },
                  { label: 'Member ID', value: <span className="font-mono text-xs">{member.id}</span> },
                ]}
              />
            </CardContent>
          </Card>
        ) : null}
        {shows('interests') ? (
          <Card data-testid="member-interests">
            <CardHeader>
              <CardTitle>Interests</CardTitle>
              <CardDescription>Topics this member comes back to.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {member.interests.map((interest) => (
                <Badge key={interest} variant="secondary">
                  {INTEREST[interest]}
                </Badge>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </DashboardGrid>
    </>
  )
}
