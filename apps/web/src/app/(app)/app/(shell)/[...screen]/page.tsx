import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@hyperspace/ui/components/empty'
import { HammerIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccessForPath } from '@/data'
import { PageHeader } from '@/modules/page-header'

type Props = { params: Promise<{ screen: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const access = await screenAccessForPath((await params).screen)
  return { title: !access ? 'Not found' : access.allowed ? access.screen.label : 'Not allowed' }
}

/**
 * Every route under the shell that has no page of its own yet. It answers
 * three ways: the screen is on its way, the screen is not for this role, or
 * there is no such screen. A screen replaces this by adding its own route
 * folder, and that page starts with the same gate: `screenAccess`.
 */
export default async function ScreenPage({ params }: Props) {
  const access = await screenAccessForPath((await params).screen)
  if (!access) notFound()
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  return (
    <>
      <PageHeader title={access.screen.label} />
      <Empty className="border" data-testid="not-built-yet">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HammerIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Not built yet</EmptyTitle>
          <EmptyDescription>
            {access.screen.label} has a place in the navigation and no screen yet. {access.level === 'read' ? 'Your role will be able to read it.' : 'Your role will be able to work in it.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </>
  )
}
