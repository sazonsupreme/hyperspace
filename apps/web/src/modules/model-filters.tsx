import { Button } from '@hyperspace/ui/components/button'
import { ButtonGroup } from '@hyperspace/ui/components/button-group'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import Link from 'next/link'

export interface ModelChoice {
  key: string
  label: string
  /** What the model scores, in a line. */
  meaning: string
  /** "Off", then each level its score can be held to. One is active. */
  levels: { label: string; href: string; active: boolean }[]
}

/**
 * Module: put models to work as filters. Each model scores every record; pick
 * a level and only the records it scores at or above that level are kept. Any
 * number of models can be on at once, and each choice is a link, so the set in
 * use lives in the address.
 */
export function ModelFilters({ title, description, models }: { title: string; description?: string; models: ModelChoice[] }) {
  return (
    <Card data-module="model-filters">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {models.map((model) => {
          const on = model.levels.some((level, i) => i > 0 && level.active)
          return (
            <div key={model.key} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0" data-model={model.key} data-on={on || undefined}>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium">{model.label}</p>
                <p className="text-xs text-muted-foreground">{model.meaning}</p>
              </div>
              <ButtonGroup role="group" aria-label={`${model.label}: keep scores at or above`}>
                {model.levels.map((level) => (
                  <Button key={level.label} size="sm" variant={level.active ? 'default' : 'outline'} aria-current={level.active ? 'true' : undefined} render={<Link href={level.href} scroll={false} />}>
                    {level.label}
                  </Button>
                ))}
              </ButtonGroup>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
