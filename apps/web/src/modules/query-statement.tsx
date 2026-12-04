import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'

/**
 * Module: the query a screen has formed, written out for reading, with a line
 * of facts about how it ran. For showing a person exactly what was asked.
 */
export function QueryStatement({ title, description, statement, facts = [] }: { title: string; description?: string; statement: string; /** Such as "Scanned 9,812 rows". */ facts?: string[] }) {
  return (
    <Card data-module="query-statement">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {/* Focusable, so a long statement can be scrolled with the keyboard. */}
        <pre tabIndex={0} role="group" aria-label={title} className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50" data-testid="statement">
          {statement}
        </pre>
        {facts.length ? (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-muted-foreground" data-testid="statement-facts">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  )
}
