import { Alert, AlertDescription, AlertTitle } from '@hyperspace/ui/components/alert'
import { InfoIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Module: a boxed note inside a page. For something a person should know, not something that went wrong. */
export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Alert data-module="callout">
      <InfoIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}
