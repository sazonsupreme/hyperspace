import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@hyperspace/ui/components/empty'
import { LockIcon } from 'lucide-react'

/** What a screen shows a role that may not see it. */
export function PermissionDenied({ screen }: { screen: string }) {
  return (
    <Empty className="border" data-testid="permission-denied">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LockIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>You don&apos;t have access to {screen}</EmptyTitle>
        <EmptyDescription>Your role doesn&apos;t include this screen. Ask an admin if that looks wrong.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
