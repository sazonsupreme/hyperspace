import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { Progress, ProgressLabel } from '@hyperspace/ui/components/progress'

export interface RankedRow {
  key: string
  label: string
  /** From 0 to 100: how full the bar is. */
  value: number
  /** What to print beside the bar, such as "62%" or "62 of 100". */
  display: string
  /** One line under the label that says what it means. */
  note?: string
}

/** Module: a few items in order, each with a bar for how big it is. */
export function RankedList({ title, description, rows }: { title: string; description?: string; rows: RankedRow[] }) {
  return (
    <Card data-module="ranked-list">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {rows.map((row) => (
          <div key={row.key} className="flex flex-col gap-1" data-rank={row.key}>
            <Progress value={row.value} className="gap-x-3 gap-y-2">
              <ProgressLabel>{row.label}</ProgressLabel>
              <span className="ml-auto text-sm text-muted-foreground tabular-nums">{row.display}</span>
            </Progress>
            {row.note ? <p className="text-xs text-muted-foreground">{row.note}</p> : null}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
