import { Card, CardContent } from '@hyperspace/ui/components/card'

export interface Stat {
  label: string
  value: string
  /** One short line under the number: what it is compared with, or what it counts. */
  note?: string
}

/** Module: one number with its label and a line of context. */
export function StatCard({ label, value, note }: Stat) {
  return (
    <Card data-module="stat-card">
      <CardContent className="flex flex-col gap-1.5">
        <p className="eyebrow">{label}</p>
        <p className="text-3xl leading-none font-bold tracking-tight tabular-nums" data-testid="stat-value">
          {value}
        </p>
        {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      </CardContent>
    </Card>
  )
}
