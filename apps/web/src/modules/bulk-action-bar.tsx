'use client'

import { Button } from '@hyperspace/ui/components/button'
import { toast } from '@hyperspace/ui/components/toast'
import { CopyIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSelection } from './row-selection'

/**
 * Module: appears when rows are ticked, says how many, and holds the actions
 * that apply to all of them. Needs a `SelectionProvider` above it.
 */
export function BulkActionBar({ noun = 'rows', children }: { noun?: string; children?: ReactNode }) {
  const { selected, clear } = useSelection()
  return (
    // Always in the page, so screen readers hear the count change. `contents` keeps it from taking a gap while it is empty.
    <div role="status" className="contents" data-module="bulk-action-bar">
      {selected.size ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-2">
          <p className="text-sm font-medium" data-testid="selected-count">
            {selected.size} {noun} selected
          </p>
          <div className="ml-auto flex items-center gap-2">
            {children}
            <Button variant="ghost" size="sm" onClick={clear}>
              <XIcon aria-hidden="true" />
              Clear
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * A bulk action that copies one value per ticked row, such as an address, and
 * confirms with a toast. A safe action to start from: it changes nothing.
 */
export function CopySelected({ label, valueById, what }: { label: string; /** The value to copy for each row ID. */ valueById: Record<string, string>; /** Such as "email addresses". */ what: string }) {
  const { selected } = useSelection()
  const copy = async () => {
    const values = [...selected].map((id) => valueById[id]).filter((value): value is string => Boolean(value))
    try {
      await navigator.clipboard.writeText(values.join('\n'))
      toast.add({ type: 'success', title: `Copied ${values.length} ${what}` })
    } catch {
      toast.add({ type: 'error', title: 'Could not copy', description: 'The browser did not allow access to the clipboard.' })
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={copy}>
      <CopyIcon aria-hidden="true" />
      {label}
    </Button>
  )
}
