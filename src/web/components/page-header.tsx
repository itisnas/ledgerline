import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  /** Beside the title, e.g. a status badge. */
  badge?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
}

/**
 * The page title row every shell page starts with (canvas `.ph`), with an optional line under the title and actions at
 * the end.
 */
export function PageHeader({ title, badge, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{title}</h1>
          {badge}
        </div>
        {subtitle && <div className="truncate text-table text-ink-muted">{subtitle}</div>}
      </div>
      {actions}
    </div>
  )
}
