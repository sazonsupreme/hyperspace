'use client'

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@hyperspace/ui/components/alert-dialog'
import { Button } from '@hyperspace/ui/components/button'
import { toast } from '@hyperspace/ui/components/toast'
import { useState, useTransition } from 'react'

/**
 * Module: asks before doing something that cannot be undone. A button opens
 * the question; "confirm" runs the action the page gave it, closes the
 * question, and says it is done.
 *
 * `action` is a server action: a function the page marks with 'use server'.
 * It is the one kind of function a page can hand to a module that runs in the
 * browser. The action itself must check that the person may do the thing.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirm,
  cancel = 'Cancel',
  destructive = false,
  action,
  done,
}: {
  /** The words on the button that opens the question. */
  trigger: string
  /** The question, such as "Remove this member?". */
  title: string
  /** What will happen, in a sentence. Say so if it cannot be undone. */
  description: string
  /** The words on the button that goes ahead, such as "Remove". Never "OK" or "Yes". */
  confirm: string
  cancel?: string
  /** True when going ahead removes or loses something. Both buttons that lead there turn red. */
  destructive?: boolean
  /** A server action. Runs when the person confirms. */
  action: () => Promise<void>
  /** Shown as a short message once the action has finished, such as "Member removed". */
  done?: string
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const variant = destructive ? 'destructive' : 'default'
  const run = () =>
    startTransition(async () => {
      await action()
      setOpen(false)
      if (done) toast.add({ type: 'success', title: done })
    })
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant={destructive ? 'destructive' : 'outline'} data-module="confirm-dialog" />}>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancel}</AlertDialogCancel>
          <AlertDialogAction variant={variant} disabled={pending} onClick={run}>
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
