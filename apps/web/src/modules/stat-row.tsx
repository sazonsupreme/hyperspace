import { StatCard, type Stat } from './stat-card'

/** Module: the headline numbers across the top of a page, two to four of them. */
export function StatRow({ stats, label = 'Headline numbers' }: { stats: Stat[]; label?: string }) {
  return (
    <section aria-label={label} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-module="stat-row">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </section>
  )
}
