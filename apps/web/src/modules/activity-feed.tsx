import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@hyperspace/ui/components/item'
import type { ReactNode } from 'react'

export interface FeedEntry {
  key: string
  /** A small icon for the kind of thing that happened. */
  icon: ReactNode
  /** What happened, as a sentence. May hold a link. */
  title: ReactNode
  /** Where, or about what. */
  detail?: string
  /** When, already formatted. */
  time: string
}

/** Module: what happened, newest first. One line per event: who did what, where, and when. */
export function ActivityFeed({ label, entries }: { /** Read by screen readers: what the feed lists. */ label: string; entries: FeedEntry[] }) {
  return (
    <ItemGroup aria-label={label} className="overflow-hidden rounded-lg border bg-card" data-module="activity-feed">
      {entries.map((entry) => (
        <Item key={entry.key} role="listitem" size="sm" className="rounded-none border-x-0 border-t-0 border-b last:border-b-0" data-row={entry.key}>
          <ItemMedia variant="icon">{entry.icon}</ItemMedia>
          <ItemContent>
            <ItemTitle>{entry.title}</ItemTitle>
            {entry.detail ? <ItemDescription>{entry.detail}</ItemDescription> : null}
          </ItemContent>
          <span className="font-mono text-xs text-muted-foreground">{entry.time}</span>
        </Item>
      ))}
    </ItemGroup>
  )
}
