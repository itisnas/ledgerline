import { useId, type ReactNode } from 'react'

/** A section's end column: why it asks what it asks, or another short note. Each child is a paragraph. */
export function WhyWeAsk({ title = 'Why we ask', children }: { title?: string; children: ReactNode }) {
  const titleId = useId()

  return (
    <aside aria-labelledby={titleId} className="why-we-ask text-table text-ink-muted">
      <h2 id={titleId} className="text-card-title font-semibold text-ink">
        {title}
      </h2>
      {children}
    </aside>
  )
}
