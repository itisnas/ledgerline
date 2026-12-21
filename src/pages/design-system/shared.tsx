import type { ReactNode } from 'react'

export const CARD = 'rounded-[12px] border border-line bg-surface shadow-card'
export const LABEL = 'text-caption font-medium text-ink-muted'

/** A numbered section of the design system page, as on canvas board 0. */
export function Section({ n, title, note, children }: { n: string; title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline gap-3 border-b border-line pb-2.5">
        <span className="font-mono text-caption text-ink-muted">{n}</span>
        <h2 className="text-section font-semibold">{title}</h2>
        <span className={LABEL}>{note}</span>
      </div>
      {children}
    </section>
  )
}
