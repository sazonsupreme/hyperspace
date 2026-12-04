import { Button } from '@hyperspace/ui/components/button'
import { ButtonGroup } from '@hyperspace/ui/components/button-group'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import Link from 'next/link'
import type { ListPage } from '@/list-query'

export interface PageSize {
  size: number
  href: string
  active: boolean
}

/** Module: where you are in a long list, the way to the next and previous page, and how many rows a page holds. */
export function PaginationBar({
  page,
  noun = 'rows',
  hrefFor,
  sizes = [],
}: {
  page: Pick<ListPage<unknown>, 'page' | 'pageCount' | 'total' | 'from' | 'to'>
  noun?: string
  hrefFor: (page: number) => string
  /** The choices of rows per page. Leave out for a list with one fixed size. */
  sizes?: PageSize[]
}) {
  const previous = page.page > 1 ? hrefFor(page.page - 1) : undefined
  const next = page.page < page.pageCount ? hrefFor(page.page + 1) : undefined
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3" data-module="pagination-bar">
      <p className="text-sm text-muted-foreground" data-testid="pagination-summary">
        {page.total ? `Showing ${page.from.toLocaleString('en-US')} to ${page.to.toLocaleString('en-US')} of ${page.total.toLocaleString('en-US')} ${noun}` : `No ${noun}`}
      </p>
      {sizes.length ? (
        <div className="flex items-center gap-2" role="group" aria-label="Rows per page" data-testid="page-sizes">
          <span className="text-sm text-muted-foreground" aria-hidden="true">
            Rows per page
          </span>
          <ButtonGroup>
            {sizes.map((option) => (
              <Button key={option.size} size="sm" variant={option.active ? 'default' : 'outline'} aria-current={option.active ? 'true' : undefined} render={<Link href={option.href} />}>
                {option.size}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          Page {page.page.toLocaleString('en-US')} of {page.pageCount.toLocaleString('en-US')}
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
