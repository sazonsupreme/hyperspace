import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@hyperspace/ui/components/accordion'
import { Button } from '@hyperspace/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@hyperspace/ui/components/dialog'
import { Field, FieldLabel } from '@hyperspace/ui/components/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@hyperspace/ui/components/hover-card'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@hyperspace/ui/components/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@hyperspace/ui/components/select'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@hyperspace/ui/components/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@hyperspace/ui/components/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@hyperspace/ui/components/tooltip'
import { InfoIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { ConfirmDialog } from '@/modules/confirm-dialog'
import { DashboardGrid } from '@/modules/dashboard-grid'
import { PageHeader } from '@/modules/page-header'

export const metadata: Metadata = { title: 'Component examples' }

/**
 * Working examples of components that the sample screens do not use. Each one
 * is the smallest correct use of that component in this repo, and each is
 * covered by a browser test with the accessibility check, open and closed.
 * Copy from here. This screen has no place in the sidebar: open it at
 * /app/examples.
 *
 * To add an example, follow "Use a component for the first time" in
 * skills/design/SKILL.md.
 */
const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
]

/** One example: the component's name, what to use it for, and the example itself. */
function Example({ id, name, use, children }: { id: string; name: string; use: string; children: ReactNode }) {
  return (
    <Card data-example={id}>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <CardDescription>{use}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export default async function ExamplesPage() {
  const access = await screenAccess('examples')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

  /** What "confirm" runs in the example below. A real one checks access again here, then makes the change. */
  async function acknowledge() {
    'use server'
    await screenAccess('examples')
  }

  return (
    <>
      <PageHeader eyebrow="For builders" title="Component examples" description="The smallest correct use of each component, tested open and closed. Copy from this file: apps/web/src/app/(app)/app/(shell)/examples/page.tsx." />
      <DashboardGrid>
        <Example id="dialog" name="Dialog" use="A short message or question in the middle of the screen. The rest of the page waits.">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>About these numbers</DialogTitle>
                <DialogDescription>Every number on this screen is worked out from synthetic data. None of it describes a real person.</DialogDescription>
              </DialogHeader>
              <DialogFooter showCloseButton />
            </DialogContent>
          </Dialog>
        </Example>

        <Example id="confirm-dialog" name="Confirm dialog (a module, on the alert dialog)" use="Asks before something that cannot be undone. Use the ConfirmDialog module, not the alert dialog by hand.">
          <ConfirmDialog
            trigger="Remove member"
            title="Remove this member?"
            description="This cannot be undone. In this example nothing is removed."
            confirm="Remove"
            cancel="Keep"
            destructive
            action={acknowledge}
            done="Nothing was removed: this is an example"
          />
        </Example>

        <Example id="sheet" name="Sheet" use="A panel that slides in from the side, for the details of one thing without leaving the page.">
          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>Open panel</SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Member details</SheetTitle>
                <SheetDescription>A sheet keeps the list in view behind it.</SheetDescription>
              </SheetHeader>
              <p className="px-4 text-sm">Put a description list or a short form here.</p>
              <SheetFooter>
                <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </Example>

        <Example id="popover" name="Popover" use="A small panel attached to the button that opened it, for a few details or settings.">
          <Popover>
            <PopoverTrigger render={<Button variant="outline" />}>How is this worked out?</PopoverTrigger>
            <PopoverContent>
              <PopoverHeader>
                <PopoverTitle>Engagement score</PopoverTitle>
                <PopoverDescription>From 0 to 100. Higher means the member does more, more often.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </Example>

        <Example id="hover-card" name="Hover card" use="A preview of where a link leads, shown when a person points at it.">
          <HoverCard>
            <HoverCardTrigger render={<Link href="/app/members/member-0001-SYNTHETIC" className="text-sm font-medium underline underline-offset-4" />}>Avery Lantern</HoverCardTrigger>
            <HoverCardContent>
              <p className="text-sm font-medium">Avery Lantern</p>
              <p className="text-xs text-muted-foreground">Active member, North region.</p>
            </HoverCardContent>
          </HoverCard>
        </Example>

        <Example id="tooltip" name="Tooltip" use="One line that names an icon-only button when a person points at it or tabs to it. Never the only place something is explained.">
          <Tooltip>
            <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="What engagement means" />}>
              <InfoIcon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>What engagement means</TooltipContent>
          </Tooltip>
        </Example>

        <Example id="tabs" name="Tabs" use="Two to five views of the same thing, one on screen at a time.">
          <Tabs defaultValue="summary">
            <TabsList>
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
            <TabsContent value="summary" className="text-sm">
              The summary of the record goes here.
            </TabsContent>
            <TabsContent value="history" className="text-sm">
              What happened to the record goes here.
            </TabsContent>
          </Tabs>
        </Example>

        <Example id="accordion" name="Accordion" use="A list of headings that each open to show more, such as questions and answers.">
          <Accordion>
            <AccordionItem value="what">
              <AccordionTrigger>What is a signal?</AccordionTrigger>
              <AccordionContent>Something worked out about a member, with a strength from 0 to 100.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="where">
              <AccordionTrigger>Where does the data come from?</AccordionTrigger>
              <AccordionContent>From a mock insights system. All of it is synthetic.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </Example>

        <Example id="select" name="Select" use="One choice from a short list, inside a form. For a choice that changes the page, use links (DashboardFilters).">
          <Field className="max-w-56">
            <FieldLabel htmlFor="example-period">Period</FieldLabel>
            <Select defaultValue="30" items={PERIODS}>
              <SelectTrigger id="example-period" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map((period) => (
                  <SelectItem key={period.value} value={period.value}>
                    {period.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </Example>
      </DashboardGrid>
    </>
  )
}
