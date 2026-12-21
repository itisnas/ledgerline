import type { ReactNode } from 'react'

/** The page title row every shell page starts with (canvas `.ph`), with an optional line under the title. */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{title}</h1>
        {subtitle && <p className="truncate text-table text-ink-muted">{subtitle}</p>}
      </div>
    </div>
  )
}
