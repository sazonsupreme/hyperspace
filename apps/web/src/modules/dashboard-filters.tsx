import { Button } from '@hyperspace/ui/components/button'
import { ButtonGroup } from '@hyperspace/ui/components/button-group'
import Link from 'next/link'

export interface FilterGroup {
  label: string
  options: { label: string; href: string; active: boolean }[]
}

/**
 * Module: the choices that drive every card on a page, such as which segment
 * to look at and what to break the numbers down by. Each choice is a link, so
 * the view lives in the address.
 */
export function DashboardFilters({ groups }: { groups: FilterGroup[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3" data-module="dashboard-filters">
      {groups.map((group) => (
        <nav key={group.label} aria-label={group.label} className="flex items-center gap-3">
          <span className="eyebrow" aria-hidden="true">
            {group.label}
          </span>
          <ButtonGroup>
            {group.options.map((option) => (
              <Button key={option.label} size="sm" variant={option.active ? 'default' : 'outline'} aria-current={option.active ? 'true' : undefined} render={<Link href={option.href} scroll={false} />}>
                {option.label}
              </Button>
            ))}
          </ButtonGroup>
        </nav>
      ))}
    </div>
  )
}
