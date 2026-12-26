import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'
import type { Crumb } from '../route-meta'

export function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-table text-ink-muted">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1

        return (
          <Fragment key={c.label}>
            {i > 0 && <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" />}
            {last ? (
              <span aria-current="page" className="truncate font-medium text-ink">
                {c.label}
              </span>
            ) : (
              <Link {...c.link} className="truncate rounded-sm hover:text-ink">
                {c.label}
              </Link>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
