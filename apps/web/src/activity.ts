/**
 * What the Activity and Data visualization screens share: the labels for an
 * activity query, how a query is read from and written to the address, and the
 * query written out as a statement a person can read.
 * Pure, so the pages and the tests share them.
 */
import type { ActivityEvent, ActivityQuery } from '@hyperspace/schema'
import { CHANNEL, INTEREST, REGION, SEGMENT, SIGNAL, type SignalKey } from './insights'

export type EventType = ActivityEvent['type']
export type Measure = ActivityQuery['measure']
export type GroupBy = ActivityQuery['groupBy']
export type Days = ActivityQuery['days']
export type ModelFilter = NonNullable<ActivityQuery['models']>[number]

export const EVENT_TYPES: EventType[] = ['visit', 'view', 'search', 'save', 'share', 'message-open']
/** The name of each kind of event, and what a member did, to follow their name in a sentence. */
export const EVENT: Record<EventType, { label: string; did: string }> = {
  visit: { label: 'Visits', did: 'visited' },
  view: { label: 'Views', did: 'viewed a page' },
  search: { label: 'Searches', did: 'ran a search' },
  save: { label: 'Saves', did: 'saved something' },
  share: { label: 'Shares', did: 'shared something' },
  'message-open': { label: 'Messages', did: 'opened a message' },
}

export const DAYS: Days[] = [7, 14, 30]
export const MEASURES: Measure[] = ['events', 'members', 'events-per-member']
export const MEASURE: Record<Measure, { label: string; column: string; sql: string }> = {
  events: { label: 'Events', column: 'Events', sql: 'COUNT(*)' },
  members: { label: 'Members', column: 'Members', sql: 'COUNT(DISTINCT member_id)' },
  'events-per-member': { label: 'Events per member', column: 'Events per member', sql: 'COUNT(*) / COUNT(DISTINCT member_id)' },
}
export const GROUPS: GroupBy[] = ['type', 'channel', 'topic', 'segment', 'region', 'day']
export const GROUP: Record<GroupBy, { label: string; sql: string }> = {
  type: { label: 'Event type', sql: 'events.type' },
  channel: { label: 'Channel', sql: 'events.channel' },
  topic: { label: 'Topic', sql: 'events.topic' },
  segment: { label: 'Segment', sql: 'members.segment' },
  region: { label: 'Region', sql: 'members.region' },
  day: { label: 'Day', sql: 'DATE(events.occurred_at)' },
}

/** The levels a model's score can be held to. */
export const LEVELS = [40, 60, 80] as const
export const MODEL_KEYS = Object.keys(SIGNAL) as SignalKey[]

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** A group's key as a person reads it: "mobile" becomes "Mobile", "2025-12-24" becomes "Dec 24". */
export function groupLabel(groupBy: GroupBy, key: string): string {
  if (groupBy === 'day') return dayFormat.format(new Date(`${key}T00:00:00Z`))
  const labels: Record<string, string> =
    groupBy === 'type' ? Object.fromEntries(EVENT_TYPES.map((type) => [type, EVENT[type].label])) : groupBy === 'channel' ? CHANNEL : groupBy === 'topic' ? INTEREST : groupBy === 'region' ? REGION : Object.fromEntries(Object.entries(SEGMENT).map(([k, v]) => [k, v.label]))
  return labels[key] ?? key
}

/** Model filters in the address: `at-risk:60,deal-seeker:40`. Anything it does not know is dropped; a model appears once. */
export function modelsFrom(value: string | undefined): ModelFilter[] {
  const filters: ModelFilter[] = []
  for (const part of (value ?? '').split(',')) {
    const [key, level] = part.split(':')
    const min = Number(level)
    if (MODEL_KEYS.includes(key as SignalKey) && (LEVELS as readonly number[]).includes(min) && !filters.some((filter) => filter.key === key)) filters.push({ key: key as SignalKey, min })
  }
  return MODEL_KEYS.flatMap((key) => filters.filter((filter) => filter.key === key))
}

/** The address value for a set of model filters. Undefined when there are none. */
export function modelsParam(models: ModelFilter[]): string | undefined {
  return models.map((model) => `${model.key}:${model.min}`).join(',') || undefined
}

/** The same filters with one model set to a level, or taken off with `undefined`. */
export function withModel(models: ModelFilter[], key: SignalKey, min: number | undefined): ModelFilter[] {
  const others = models.filter((model) => model.key !== key)
  return MODEL_KEYS.flatMap((k) => (k === key ? (min === undefined ? [] : [{ key, min }]) : others.filter((model) => model.key === k)))
}

/**
 * The query written out the way a data tool would show it. It is for reading:
 * the partner is sent the query object, not this text.
 */
export function statement(query: ActivityQuery): string {
  const needsMembers = query.groupBy === 'segment' || query.groupBy === 'region' || Boolean(query.segment) || Boolean(query.models?.length)
  const where = [`events.occurred_at >= NOW() - INTERVAL '${query.days} days'`]
  if (query.types?.length) where.push(`events.type IN (${query.types.map((type) => `'${type}'`).join(', ')})`)
  if (query.segment) where.push(`members.segment = '${query.segment}'`)
  for (const model of query.models ?? []) where.push(`score(members, '${model.key}') >= ${model.min}`)
  return [
    `SELECT ${GROUP[query.groupBy].sql} AS ${query.groupBy}, ${MEASURE[query.measure].sql} AS ${query.measure.replaceAll('-', '_')}`,
    'FROM events',
    ...(needsMembers ? ['JOIN members ON members.id = events.member_id'] : []),
    `WHERE ${where.join('\n  AND ')}`,
    `GROUP BY ${GROUP[query.groupBy].sql}`,
    `ORDER BY ${query.groupBy === 'day' ? '1' : '2 DESC'}`,
  ].join('\n')
}

/** A whole number with thousands separators, or one decimal place for a ratio. */
export const count = (value: number): string => (Number.isInteger(value) ? value.toLocaleString('en-US') : value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
