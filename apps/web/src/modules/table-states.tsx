import { Alert, AlertDescription, AlertTitle } from '@hyperspace/ui/components/alert'
import { Button } from '@hyperspace/ui/components/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@hyperspace/ui/components/empty'
import { Skeleton } from '@hyperspace/ui/components/skeleton'
import { CircleAlertIcon, InboxIcon, SearchXIcon } from 'lucide-react'
import Link from 'next/link'

/**
 * Module: what a list shows when it has no rows to show. Three different
 * situations, and a person should be able to tell them apart at a glance:
 * nothing exists yet, nothing matched, or the data could not be fetched.
 */

/** Nothing exists yet. */
export function TableEmpty({ title, description }: { title: string; description: string }) {
  return (
    <Empty className="border" data-testid="table-empty">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <InboxIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** There are records, and none matched the search or the filter. */
export function NoResults({ clearHref, what = 'results' }: { clearHref: string; what?: string }) {
  return (
    <Empty className="border" data-testid="no-results">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No {what} match</EmptyTitle>
        <EmptyDescription>Try a different search, or clear the search and the filter.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" render={<Link href={clearHref} />}>
          Clear search and filter
        </Button>
      </EmptyContent>
    </Empty>
  )
}

/** The data could not be fetched. Says so plainly, and offers to try again. */
export function TableError({ title, description, retryHref }: { title: string; description: string; retryHref: string }) {
  return (
    <Alert variant="destructive" role="alert" data-testid="table-error">
      <CircleAlertIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {description}
        <Button variant="outline" size="sm" render={<Link href={retryHref} />}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  )
}

/** Shown while the rows load: the shape of the table, in grey. */
export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4" aria-hidden="true" data-testid="table-skeleton">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
