import { Badge } from '@hyperspace/ui/components/badge'

/**
 * Module: one shared vocabulary for status. A screen says what a status means
 * (its tone); this decides how every tone looks, so "live" never looks one way
 * in a table and another on a detail page.
 */
export type Tone = 'positive' | 'neutral' | 'info' | 'negative'

const VARIANT = { positive: 'default', neutral: 'secondary', info: 'outline', negative: 'destructive' } as const

export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <Badge variant={VARIANT[tone]} data-tone={tone}>
      {label}
    </Badge>
  )
}
