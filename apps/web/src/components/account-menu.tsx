'use client'

import { ROLE_LABELS } from '@hyperspace/repository/permissions'
import { Avatar, AvatarFallback } from '@hyperspace/ui/components/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@hyperspace/ui/components/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@hyperspace/ui/components/sidebar'
import { ChevronsUpDownIcon, LogOutIcon, SunMoonIcon, UsersIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useTransition } from 'react'
import { signOutAction, switchUserAction } from '@/app/(app)/app/actions'
import type { SessionUser } from '@/data'
import { shown } from '@/display'

export interface SwitchableUser {
  userId: string
  name: string
  role: SessionUser['role']
}

const initials = (name: string) =>
  shown(name)
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export function AccountMenu({ user, switchable }: { user: SessionUser; switchable: SwitchableUser[] }) {
  const { isMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const [, startTransition] = useTransition()

  const switchTo = (userId: string) => {
    const form = new FormData()
    form.set('userId', userId)
    startTransition(() => switchUserAction(form))
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}>
            {/* Named by its own text, with a prefix for screen readers. An aria-label here would hide the name and role on show. */}
            <span className="sr-only">Account menu:</span>
            <Avatar>
              {/* The stock muted text on a muted circle is 4.34:1, just under what small text needs. */}
              <AvatarFallback className="text-foreground">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium" data-testid="account-name">
                {shown(user.name)}
              </span>
              <span className="truncate text-xs" data-testid="account-role">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
            <ChevronsUpDownIcon className="ml-auto size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={4}>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="grid text-sm leading-tight">
                  <span className="truncate font-medium">{shown(user.name)}</span>
                  <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <SunMoonIcon aria-hidden="true" />
                Theme
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={(value) => setTheme(String(value))}>
                  <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            {switchable.length ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <UsersIcon aria-hidden="true" />
                  Switch user
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="max-h-96 overflow-y-auto">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Prototype only: demo users.</DropdownMenuLabel>
                    {switchable.map((other) => (
                      <DropdownMenuItem key={other.userId} disabled={other.userId === user.userId} onClick={() => switchTo(other.userId)}>
                        <div className="grid leading-tight">
                          <span>{shown(other.name)}</span>
                          <span className="text-xs text-muted-foreground">{ROLE_LABELS[other.role]}</span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => startTransition(() => signOutAction())}>
              <LogOutIcon aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
