import type { ReactNode } from 'react'

type PageHeaderProps = { title: string; subtitle?: ReactNode; actions?: ReactNode }

/** The page title row every shell page starts with (canvas `.ph`), with an optional line under the title and actions at the end. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{title}</h1>
        {subtitle && <div className="truncate text-table text-ink-muted">{subtitle}</div>}
      </div>
      {actions}
    </div>
  )
}
