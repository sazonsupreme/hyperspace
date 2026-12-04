import { ROLE_LABELS } from '@hyperspace/repository/permissions'
import { Card, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { ArrowRightIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { listMembers } from '@/data/audience'
import { listCatalogItems } from '@/data/catalog'
import { shown } from '@/display'
import { average, share, STRONG } from '@/insights'
import { Callout } from '@/modules/callout'
import { CardGrid } from '@/modules/card-grid'
import { PageHeader } from '@/modules/page-header'
import { StatRow } from '@/modules/stat-row'
import { navigationFor } from '@/navigation/visible'
import { PRODUCT_NAME } from '@/product'

export const metadata: Metadata = { title: 'Home' }

/** What each example screen is for, in a line. A screen with no line here shows what the role can do in it. */
const ABOUT: Record<string, string> = {
  items: 'A list with search, filters, sorting and pages.',
  insights: 'A dashboard with insights that switch on and off.',
  members: 'A list with selection, two views, and a profile for each member.',
}

/**
 * Home: who is signed in, the headline numbers from the example data, and a
 * card for every screen the role can reach.
 */
export default async function HomePage() {
  const access = await screenAccess('home')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />
  const { user } = access.session
  const reachable = navigationFor(user.role).flatMap((section) => section.items).filter((item) => item.screen.id !== 'home')
  // Home still opens when a partner system is down: the numbers are simply left out.
  const [audience, catalog] = await Promise.all([listMembers(), listCatalogItems()])
  const members = audience.ok ? audience.members : []
  const items = catalog.ok ? catalog.items : []

  return (
    <>
      <PageHeader eyebrow={`Welcome to ${PRODUCT_NAME}`} title="Home" description={`Signed in as ${shown(user.name)}, ${ROLE_LABELS[user.role]}.`} />
      {/* The same line again for the tests and for screen readers that jump by landmark. */}
      <p className="sr-only" data-testid="signed-in-as">
        Signed in as {shown(user.name)}, {ROLE_LABELS[user.role]}.
      </p>
      <Callout title="This is a prototype on synthetic data">Nothing here is a real person, company or product. Every record is made up, and says so where it is stored.</Callout>

      {members.length || items.length ? (
        <StatRow
          stats={[
            ...(members.length
              ? [
                  { label: 'Members', value: String(members.length), note: 'In the example audience' },
                  { label: 'Average engagement', value: String(average(members.map((member) => member.engagement))), note: 'Out of 100' },
                  { label: 'At risk', value: `${share(members.filter((member) => member.signals.some((signal) => signal.key === 'at-risk' && signal.score >= STRONG)).length, members.length)}%`, note: 'Of the audience' },
                ]
              : []),
            ...(items.length ? [{ label: 'Catalog items', value: String(items.length), note: `${items.filter((item) => item.status === 'active').length} active` }] : []),
          ]}
        />
      ) : null}

      <section aria-labelledby="reachable-title" className="flex flex-col gap-3">
        <h2 id="reachable-title" className="eyebrow">
          Where you can go
        </h2>
        {reachable.length ? (
          <div data-testid="reachable">
            <CardGrid
              label="Screens you can open"
              items={reachable}
              itemKey={(item) => item.screen.id}
              render={(item) => (
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle>
                      <Link href={item.href} className="inline-flex items-center gap-1.5 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                        {item.screen.label}
                        <ArrowRightIcon className="size-4" aria-hidden="true" />
                      </Link>
                    </CardTitle>
                    <CardDescription>
                      {ABOUT[item.screen.id] ?? (item.screen.built ? 'An example screen.' : 'Not built yet.')} {item.level === 'act' ? 'You can work in it.' : 'You can read it.'}
                    </CardDescription>
                  </CardHeader>
                </Card>
              )}
            />
          </div>
        ) : (
          <p className="text-sm">Your role has no other screens yet.</p>
        )}
      </section>
    </>
  )
}
