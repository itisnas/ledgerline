import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  detail: string
  children?: ReactNode
}

/** The open section's title, how much it holds, then its actions (canvas CmpWorkspace, centre). */
export function SectionHeading({ title, detail, children }: SectionHeadingProps) {
  return (
    // As tall as the evidence button, so a section without evidence keeps its title and fields where they were.
    <div className="flex min-h-7 items-center gap-2.5">
      <h2 id="section-heading" className="text-section font-semibold">
        {title}
      </h2>
      <span className="text-table text-ink-muted">{detail}</span>
      <span className="flex-1" />
      {children}
    </div>
  )
}
