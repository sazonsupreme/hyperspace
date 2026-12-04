'use client'

import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@hyperspace/ui/components/breadcrumb'
import type { Role } from '@hyperspace/schema'
import { usePathname } from 'next/navigation'
import { APP_BASE, GROUP_LABELS } from '@/navigation/registry'
import { resolveScreen } from '@/navigation/visible'

/** Group, then screen. */
export function AppBreadcrumb({ role }: { role: Role }) {
  const pathname = usePathname()
  const segments = pathname.slice(APP_BASE.length).split('/').filter(Boolean)
  const resolved = resolveScreen(segments, role)
  const screen = resolved.kind === 'notFound' ? undefined : resolved.screen
  const group = screen ? GROUP_LABELS[screen.group] : null

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {group ? (
          <>
            <BreadcrumbItem className="hidden md:block">{group}</BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
          </>
        ) : null}
        <BreadcrumbItem>
          <BreadcrumbPage>{screen?.label ?? 'Not found'}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
