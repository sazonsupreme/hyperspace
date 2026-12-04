import { Button } from '@hyperspace/ui/components/button'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import Link from 'next/link'
import type { ListPage } from '@/list-query'

/** Module: where you are in a long list, and the way to the next and previous page. */
export function PaginationBar({ page, noun = 'rows', hrefFor }: { page: Pick<ListPage<unknown>, 'page' | 'pageCount' | 'total' | 'from' | 'to'>; noun?: string; hrefFor: (page: number) => string }) {
  const previous = page.page > 1 ? hrefFor(page.page - 1) : undefined
  const next = page.page < page.pageCount ? hrefFor(page.page + 1) : undefined
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3" data-module="pagination-bar">
      <p className="text-sm text-muted-foreground" data-testid="pagination-summary">
        {page.total ? `Showing ${page.from} to ${page.to} of ${page.total} ${noun}` : `No ${noun}`}
      </p>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          Page {page.page} of {page.pageCount}
        </span>
        {previous ? (
          <Button variant="outline" size="sm" render={<Link href={previous} rel="prev" />}>
            <ChevronLeftIcon aria-hidden="true" />
            Previous
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeftIcon aria-hidden="true" />
            Previous
          </Button>
        )}
        {next ? (
          <Button variant="outline" size="sm" render={<Link href={next} rel="next" />}>
            Next
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        )}
      </div>
    </nav>
  )
}
