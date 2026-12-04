'use client'

import { Button } from '@hyperspace/ui/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@hyperspace/ui/components/dropdown-menu'
import { EllipsisIcon } from 'lucide-react'
import Link from 'next/link'

export interface RowAction {
  label: string
  href: string
}

/** Module: the three-dot menu of things to do with one record. Each action is a link. */
export function RowActions({ label, actions }: { /** Such as "Actions for Avery Lantern". */ label: string; actions: RowAction[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} data-module="row-actions" />}>
        <EllipsisIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {actions.map((action) => (
          <DropdownMenuItem key={action.label} render={<Link href={action.href} />}>
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
