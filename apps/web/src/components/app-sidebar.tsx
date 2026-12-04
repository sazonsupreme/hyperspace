'use client'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@hyperspace/ui/components/sidebar'
import { OrbitIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AccountMenu, type SwitchableUser } from '@/components/account-menu'
import type { SessionUser } from '@/data'
import { APP_BASE } from '@/navigation/registry'
import { navigationFor, outLinksFor } from '@/navigation/visible'
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/product'

/** The shell's sidebar. It renders the registry for the signed-in role; it knows nothing about any one screen. */
export function AppSidebar({ user, switchable }: { user: SessionUser; switchable: SwitchableUser[] }) {
  const pathname = usePathname()
  const sections = navigationFor(user.role)
  const links = outLinksFor(user.role)
  const isActive = (href: string) => (href === APP_BASE ? pathname === APP_BASE : pathname === href || pathname.startsWith(`${href}/`))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href={APP_BASE} />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <OrbitIcon className="size-4" aria-hidden="true" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{PRODUCT_NAME}</span>
                <span className="truncate text-xs">{PRODUCT_TAGLINE}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          {sections.map((section) => (
            <SidebarGroup key={section.group}>
              {section.label ? <SidebarGroupLabel>{section.label}</SidebarGroupLabel> : null}
              <SidebarMenu>
                {section.items.map(({ screen, href }) => (
                  <SidebarMenuItem key={screen.id}>
                    <SidebarMenuButton tooltip={screen.label} isActive={isActive(href)} render={<Link href={href} data-nav={screen.id} />}>
                      <screen.icon aria-hidden="true" />
                      <span>{screen.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
          {links.length ? (
            <SidebarGroup>
              <SidebarGroupLabel>Links</SidebarGroupLabel>
              <SidebarMenu>
                {links.map((link) => (
                  <SidebarMenuItem key={link.id}>
                    {/* A plain link on purpose: the back office has its own root layout, so this is a full page load. */}
                    <SidebarMenuButton tooltip={link.label} render={<a href={link.href} data-nav={link.id} />}>
                      <link.icon aria-hidden="true" />
                      <span>{link.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ) : null}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <AccountMenu user={user} switchable={switchable} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
