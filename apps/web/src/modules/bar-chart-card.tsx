'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@hyperspace/ui/components/chart'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'

export interface ChartRow {
  label: string
  value: number
}

/**
 * Module: one measure compared across a few categories, as bars. The same
 * numbers are also in a table that only screen readers meet, so the chart is
 * never the only way to get at them.
 */
export function BarChartCard({ title, description, measure, rows, suffix = '', max }: { title: string; description?: string; measure: string; rows: ChartRow[]; suffix?: string; max?: number }) {
  const config = { value: { label: measure, color: 'var(--chart-1)' } } satisfies ChartConfig
  return (
    <Card data-module="bar-chart-card">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-56 w-full" aria-hidden="true">
          <BarChart accessibilityLayer={false} data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis width={36} tickLine={false} axisLine={false} allowDecimals={false} domain={max === undefined ? undefined : [0, max]} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={6} maxBarSize={56} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
        <table className="sr-only">
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">{measure}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  {row.value}
                  {suffix}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
