import { cn } from '@hyperspace/ui/lib/utils'
import type { ReactNode } from 'react'

/** Module: the layout for a page of cards. Two across on a laptop, one on a narrow screen. */
export function DashboardGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid gap-4 lg:grid-cols-2', className)} data-module="dashboard-grid">
      {children}
    </div>
  )
}

/** A card that takes the full width of the grid. */
export function DashboardWide({ children }: { children: ReactNode }) {
  return <div className="lg:col-span-2">{children}</div>
}
