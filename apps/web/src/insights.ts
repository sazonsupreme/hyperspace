/**
 * What the example insight screens work out from the audience: counts,
 * averages and shares, each as plain rows a chart or a list can draw.
 * Pure, so the pages and the tests share them.
 */
import type { Member } from '@hyperspace/schema'
import type { Tone } from '@/modules/status-badge'

export type SignalKey = Member['signals'][number]['key']
export type Dimension = 'segment' | 'region' | 'channel'

export const DIMENSIONS: Dimension[] = ['segment', 'region', 'channel']
export const DIMENSION_LABELS: Record<Dimension, string> = { segment: 'Segment', region: 'Region', channel: 'Channel' }

export const SEGMENTS: Member['segment'][] = ['new', 'active', 'lapsing', 'dormant']
export const SEGMENT: Record<Member['segment'], { label: string; tone: Tone }> = {
  new: { label: 'New', tone: 'info' },
  active: { label: 'Active', tone: 'positive' },
  lapsing: { label: 'Lapsing', tone: 'neutral' },
  dormant: { label: 'Dormant', tone: 'negative' },
}
export const REGION: Record<Member['region'], string> = { north: 'North', south: 'South', east: 'East', west: 'West' }
export const CHANNEL: Record<Member['channel'], string> = { web: 'Web', mobile: 'Mobile', email: 'Email' }
export const INTEREST: Record<Member['interests'][number], string> = {
  travel: 'Travel',
  dining: 'Dining',
  music: 'Music',
  fitness: 'Fitness',
  home: 'Home',
  technology: 'Technology',
  outdoors: 'Outdoors',
  reading: 'Reading',
}
export const SIGNAL: Record<SignalKey, { label: string; meaning: string }> = {
  'likely-to-return': { label: 'Likely to return', meaning: 'Expected to come back within a month.' },
  'prefers-mobile': { label: 'Prefers mobile', meaning: 'Does most things on a phone.' },
  'responds-to-email': { label: 'Responds to email', meaning: 'Opens and acts on email.' },
  'deal-seeker': { label: 'Deal seeker', meaning: 'Acts more often when there is an offer.' },
  'at-risk': { label: 'At risk', meaning: 'Showing signs of drifting away.' },
}

/** A signal counts as present at this strength or above. */
export const STRONG = 60

export interface Row {
  key: string
  label: string
  value: number
}

/** The values of each dimension, in the order a person expects to read them. */
const VALUES: Record<Dimension, { key: string; label: string }[]> = {
  segment: SEGMENTS.map((key) => ({ key, label: SEGMENT[key].label })),
  region: (Object.keys(REGION) as Member['region'][]).map((key) => ({ key, label: REGION[key] })),
  channel: (Object.keys(CHANNEL) as Member['channel'][]).map((key) => ({ key, label: CHANNEL[key] })),
}

export const average = (values: number[]): number => (values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0)
export const share = (part: number, whole: number): number => (whole ? Math.round((part / whole) * 100) : 0)

/** How many members fall under each value of a dimension. Every value is listed, even at zero. */
export function countBy(members: Member[], dimension: Dimension): Row[] {
  return VALUES[dimension].map(({ key, label }) => ({ key, label, value: members.filter((member) => member[dimension] === key).length }))
}

/** The average engagement score under each value of a dimension. */
export function engagementBy(members: Member[], dimension: Dimension): Row[] {
  return VALUES[dimension].map(({ key, label }) => ({ key, label, value: average(members.filter((member) => member[dimension] === key).map((member) => member.engagement)) }))
}

/** How many members joined in each month, oldest first, with no gaps. */
export function joinedByMonth(members: Member[]): Row[] {
  if (!members.length) return []
  const months = members.map((member) => member.joinedOn.slice(0, 7)).sort()
  const format = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })
  const rows: Row[] = []
  let [year, month] = months[0]!.split('-').map(Number) as [number, number]
  const last = months[months.length - 1]!
  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`
    rows.push({ key, label: format.format(new Date(Date.UTC(year, month - 1, 1))), value: months.filter((m) => m === key).length })
    if (key >= last) return rows
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
}

/** The share of members, as a whole percentage, who show each signal strongly. Strongest first. */
export function signalShares(members: Member[]): Row[] {
  return (Object.keys(SIGNAL) as SignalKey[])
    .map((key) => ({ key, label: SIGNAL[key].label, value: share(members.filter((member) => member.signals.some((signal) => signal.key === key && signal.score >= STRONG)).length, members.length) }))
    .sort((a, b) => b.value - a.value)
}

/** A list in the address: `hide=a,b`. Unknown names are dropped. */
export function hiddenFrom(value: string | undefined, known: readonly string[]): string[] {
  return (value ?? '').split(',').filter((key) => known.includes(key))
}

/** The same list with one name switched: added when absent, removed when present. Undefined when empty. */
export function toggled(hidden: string[], key: string, known: readonly string[]): string | undefined {
  const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key]
  return known.filter((k) => next.includes(k)).join(',') || undefined
}
