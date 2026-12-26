import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/web/components/button-variants'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { times } from '@/web/lib/utils'

/** The dashboard shows the latest few; "View all" has the rest. */
export const RECENT = 5

/** A recent row while it loads: the icon, two lines, the badge and the amount, at the row's own size. */
function RecentSkeleton() {
  return (
    <div aria-hidden="true">
      {times(RECENT).map((row) => (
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

type RecentCardProps = {
  title: string
  /** The heading's id, which names the card. */
  id: string
  viewAll: '/entities/$entityId/payments' | '/entities/$entityId/trades'
  entityId: string
  loading: boolean
  children: React.ReactNode
}

export function RecentCard({ title, id, viewAll, entityId, loading, children }: RecentCardProps) {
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
      skeleton={<RecentSkeleton />}
      what={title.toLowerCase()}
      onRetry={reset}
    >
      {children}
    </Panel>
  )
}
