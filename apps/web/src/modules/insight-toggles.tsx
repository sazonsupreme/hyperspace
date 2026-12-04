'use client'

import { Switch } from '@hyperspace/ui/components/switch'
import { useRouter } from 'next/navigation'
import { useId, useTransition } from 'react'

export interface InsightToggle {
  key: string
  label: string
  on: boolean
  /** The address of the same page with this one switched the other way. */
  href: string
}

/**
 * Module: a row of switches that turn parts of a page on and off. What is
 * switched off is kept in the address, so a view someone set up can be linked
 * to, reloaded and sent to someone else.
 */
export function InsightToggles({ legend, toggles }: { legend: string; toggles: InsightToggle[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const id = useId()
  return (
    <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border bg-card px-4 py-3" data-module="insight-toggles" data-pending={pending || undefined}>
      <legend className="sr-only">{legend}</legend>
      <span className="eyebrow" aria-hidden="true">
        {legend}
      </span>
      {toggles.map((toggle) => (
        <label key={toggle.key} className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={toggle.on} aria-labelledby={`${id}-${toggle.key}`} data-toggle={toggle.key} onCheckedChange={() => startTransition(() => router.push(toggle.href, { scroll: false }))} />
          <span id={`${id}-${toggle.key}`}>{toggle.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
