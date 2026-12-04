import { Button } from '@hyperspace/ui/components/button'
import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * Module: the top of one record. Where you came from, what the record is, its
 * status, a line of identifying facts, and its actions.
 */
export function RecordHeader({
  back,
  eyebrow,
  title,
  status,
  facts = [],
  actions,
}: {
  back?: { href: string; label: string }
  eyebrow?: string
  title: string
  /** Usually a `StatusBadge`. */
  status?: ReactNode
  /** Short identifying facts, such as an ID and an address. Shown in monospace. */
  facts?: string[]
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3" data-module="record-header">
      {back ? (
        <Button variant="ghost" size="sm" className="-ml-2 self-start" render={<Link href={back.href} />}>
          <ArrowLeftIcon aria-hidden="true" />
          {back.label}
        </Button>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl leading-tight font-bold">{title}</h1>
            {status}
          </div>
          {facts.length ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          ) : null}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}
