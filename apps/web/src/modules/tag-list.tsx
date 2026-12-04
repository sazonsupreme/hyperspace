import { Badge } from '@hyperspace/ui/components/badge'

export interface Tag {
  label: string
}

/** Module: small labels on a record, such as its topics. */
export function TagList({ label, tags }: { /** Read by screen readers: what the labels are. */ label: string; tags: Tag[] }) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2" data-module="tag-list">
      {tags.map((tag) => (
        <li key={tag.label}>
          <Badge variant="secondary">{tag.label}</Badge>
        </li>
      ))}
    </ul>
  )
}
