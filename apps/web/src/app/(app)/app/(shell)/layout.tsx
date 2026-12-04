import { Separator } from '@hyperspace/ui/components/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@hyperspace/ui/components/sidebar'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { AppBreadcrumb } from '@/components/app-breadcrumb'
import { AppSidebar } from '@/components/app-sidebar'
import { demoUsers, getSession } from '@/data'
import { APP_BASE } from '@/navigation/registry'

/**
 * The shell every screen sits in: sidebar, breadcrumb, and a place on the
 * right of the header for the screen's own actions. It asks who is signed in
 * on every request and sends anyone else to the sign-in page.
 */
export const dynamic = 'force-dynamic'

export default async function ShellLayout({ children }: { children: ReactNode }) {
  const session = await getSession()
  if (!session) redirect(`${APP_BASE}/sign-in`)
  const switchable = (await demoUsers()).map((u) => ({ userId: u.userId, name: u.name, role: u.role as typeof session.user.role }))

  return (
    <SidebarProvider>
      <AppSidebar user={session.user} switchable={switchable} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
          <AppBreadcrumb role={session.user.role} />
          {/* A screen's own actions land here. */}
          <div id="page-actions" className="ml-auto flex items-center gap-2" />
        </header>
        <div className="flex flex-1 flex-col gap-6 p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
