import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/web/components/button-variants'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { times } from '@/web/lib/utils'

/** The dashboard shows the latest few; "View all" has the rest. */
export const RECENT = 5

/** A recent row while it loads: the icon, two lines, the badge and the amount, at the row's own size. */
function RecentSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true">
      {times(rows).map((row) => (
        <div key={row} className="recent-row">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-2.5 w-32" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
  )
}

/** The two recent cards: one above the other under 1280px, where a row's payee and "Last updated" no longer fit. */
export function RecentGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 max-xl:grid-cols-1">{children}</div>
}

interface RecentCardProps {
  title: string
  /** The heading's id, which names the card. */
  id: string
  viewAll: '/entities/$entityId/payments' | '/entities/$entityId/trades'
  entityId: string
  loading: boolean
  /** How many rows its skeleton holds. */
  rows?: number
  children: ReactNode
}

export function RecentCard({ title, id, viewAll, entityId, loading, rows = RECENT, children }: RecentCardProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy={id}
      header={
        <div className="card-header">
          <h2 id={id} className="text-card-title font-semibold">
            {title}
          </h2>
          <Link to={viewAll} params={{ entityId }} className={buttonVariants({ variant: 'tertiary' })}>
            View all
          </Link>
        </div>
      }
      loading={loading}
      skeleton={<RecentSkeleton rows={rows} />}
      what={title.toLowerCase()}
      onRetry={reset}
    >
      {children}
    </Panel>
  )
}
