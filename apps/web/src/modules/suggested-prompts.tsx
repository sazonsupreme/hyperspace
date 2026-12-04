import { Button } from '@hyperspace/ui/components/button'
import { SparklesIcon } from 'lucide-react'
import Link from 'next/link'

export interface Prompt {
  label: string
  href: string
}

/** Module: a few ready-made questions a person can pick to start from. Each is a link to the view that answers it. */
export function SuggestedPrompts({ legend, prompts }: { legend: string; prompts: Prompt[] }) {
  return (
    <nav aria-label={legend} className="flex flex-col gap-2" data-module="suggested-prompts">
      <p className="eyebrow" aria-hidden="true">
        {legend}
      </p>
      <div className="flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <Button key={prompt.label} variant="outline" size="sm" className="h-auto py-1.5 whitespace-normal" render={<Link href={prompt.href} scroll={false} />}>
            <SparklesIcon aria-hidden="true" />
            {prompt.label}
          </Button>
        ))}
      </div>
    </nav>
  )
}
