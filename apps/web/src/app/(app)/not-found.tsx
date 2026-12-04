import { Button } from '@hyperspace/ui/components/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@hyperspace/ui/components/empty'
import Link from 'next/link'
import { APP_BASE } from '@/navigation/registry'

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No such page</EmptyTitle>
          <EmptyDescription>Nothing lives at this address.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link href={APP_BASE} />}>Back to home</Button>
        </EmptyContent>
      </Empty>
    </main>
  )
}
