import { useId, type ReactNode } from 'react'

/** A section's end column: why it asks what it asks. Each child is a paragraph. */
export function WhyWeAsk({ children }: { children: ReactNode }) {
  const titleId = useId()
  return (
    <aside aria-labelledby={titleId} className="flex flex-col gap-2.5 rounded-[12px] border border-line p-4 text-table text-ink-muted">
      <h2 id={titleId} className="text-card-title font-semibold text-ink">
        Why we ask
      </h2>
      {children}
    </aside>
  )
}
