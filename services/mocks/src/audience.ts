/**
 * The second example mock partner: an audience of members, each with a segment,
 * an engagement score and the signals worked out about them, and the activity
 * events those members made. Read-only, the way an insights system usually is
 * to the apps that show its data.
 *
 * The members are few and are served whole. The events are many, so they are
 * never served whole: a caller sends a query and gets back the counts, and at
 * most a page of matching rows. That is how a real large data set is used, and
 * it keeps the app the same whether there are ten thousand rows or ten billion.
 *
 * Replace it with the prototype's own partners: one file like this per mock.
 */
import { assertValid, type ActivityEvent, type ActivityQuery, type ActivityResult, type Member } from '@hyperspace/schema'

const DAY = 86_400_000

export class AudienceStore {
  private members = new Map<string, Member>()
  /** Newest first. */
  private events: ActivityEvent[] = []

  constructor(
    members: Member[],
    events: ActivityEvent[],
    /** Where the data ends. "The last 7 days" counts back from here. */
    private end: number,
  ) {
    this.reset(members, events)
  }

  reset(members: Member[], events: ActivityEvent[]): void {
    this.members = new Map(members.map((member) => [member.id, assertValid<Member>('objects/member', structuredClone(member))]))
    this.events = [...events].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
  }

  list(): Member[] {
    return [...this.members.values()].sort((a, b) => a.id.localeCompare(b.id))
  }

  get(id: string): Member | undefined {
    return this.members.get(id)
  }

  /** Answers a query. `empty` behaves as a partner with no rows at all. */
  query(query: ActivityQuery, empty = false): ActivityResult {
    const started = performance.now()
    const from = this.end - query.days * DAY
    const events = empty ? [] : this.events
    const types = query.types?.length ? new Set(query.types) : undefined
    // Which members pass the segment and every model. Worked out once, not per row.
    const allowed = new Set<string>()
    for (const member of this.members.values()) {
      if (query.segment && member.segment !== query.segment) continue
      if ((query.models ?? []).every((model) => (member.signals.find((signal) => signal.key === model.key)?.score ?? 0) >= model.min)) allowed.add(member.id)
    }

    const matched = events.filter((event) => allowed.has(event.memberId) && (!types || types.has(event.type)) && Date.parse(event.occurredAt) >= from)
    const keyOf = (event: ActivityEvent): string => {
      if (query.groupBy === 'day') return event.occurredAt.slice(0, 10)
      if (query.groupBy === 'segment' || query.groupBy === 'region') return this.members.get(event.memberId)![query.groupBy]
      return event[query.groupBy]
    }
    const counts = new Map<string, { events: number; members: Set<string> }>()
    // Every day of the period is listed, so a quiet day shows as zero and not as a gap.
    if (query.groupBy === 'day') for (let day = from; day < this.end; day += DAY) counts.set(new Date(day).toISOString().slice(0, 10), { events: 0, members: new Set() })
    for (const event of matched) {
      const key = keyOf(event)
      const group = counts.get(key) ?? { events: 0, members: new Set<string>() }
      group.events += 1
      group.members.add(event.memberId)
      counts.set(key, group)
    }
    const value = (group: { events: number; members: Set<string> }): number =>
      query.measure === 'events' ? group.events : query.measure === 'members' ? group.members.size : group.members.size ? Math.round((group.events / group.members.size) * 10) / 10 : 0
    const groups = [...counts.entries()].map(([key, group]) => ({ key, value: value(group) }))
    // Days in order; anything else biggest first.
    groups.sort((a, b) => (query.groupBy === 'day' ? a.key.localeCompare(b.key) : b.value - a.value || a.key.localeCompare(b.key)))

    const sample = query.sample ? matched.slice(query.sample.offset, query.sample.offset + query.sample.size) : []
    return { scanned: events.length, matched: matched.length, members: new Set(matched.map((event) => event.memberId)).size, groups, sample, tookMs: Math.round((performance.now() - started) * 100) / 100 }
  }
}
