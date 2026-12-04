'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@hyperspace/ui/components/chart'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import type { ChartRow } from './bar-chart-card'

/**
 * Module: one measure over time, as a line with a soft fill under it. The same
 * numbers are also in a table that only screen readers meet.
 */
export function LineChartCard({ title, description, measure, rows }: { title: string; description?: string; measure: string; rows: ChartRow[] }) {
  const config = { value: { label: measure, color: 'var(--chart-1)' } } satisfies ChartConfig
  return (
    <Card data-module="line-chart-card">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-56 w-full" aria-hidden="true">
          <AreaChart accessibilityLayer={false} data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
            <YAxis width={36} tickLine={false} axisLine={false} allowDecimals={false} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
            <Area dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2} fill="var(--color-value)" fillOpacity={0.18} isAnimationActive={false} />
          </AreaChart>
        </ChartContainer>
        <table className="sr-only">
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">{measure}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
