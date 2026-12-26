import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { activityQuery } from './api'
import { RECENT_ACTIVITY, type ActivityEvent, type ActivityTone } from '@/contract'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Skeleton } from '@/web/components/skeleton'
import { formatDateTime } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'

const HEADING_ID = 'recent-activity'

const DOT: Record<ActivityTone, string> = {
  danger: 'border-danger',
  warning: 'border-warning',
  info: 'border-info',
  done: 'border-primary-fill bg-primary-fill',
  neutral: '',
}

function ActivityHeader() {
  return (
    <div className="flex min-h-13 shrink-0 items-center border-b border-line px-4">
      <h2 id={HEADING_ID} className="text-section font-semibold">
        Recent activity
      </h2>
    </div>
  )
}

function ActivityItem({ event }: { event: ActivityEvent }) {
  return (
    <li className="timeline-item">
      <span aria-hidden="true" className={cn('timeline-dot', DOT[event.tone])} />
      <span className="flex min-w-0 flex-col">
        {/* One line each, so every row matches the skeleton; the full text is still read out. */}
        <span className="truncate text-table">{event.message}</span>
        <span className="text-caption text-ink-muted">
          {event.entityName} · {formatDateTime(event.at)}
        </span>
      </span>
    </li>
  )
}

function ActivityList() {
  const { data: events } = useSuspenseQuery(activityQuery())
  if (events.length === 0) return <PanelEmpty title="No activity yet" />

  return (
    // Live, so a line that arrives while the dashboard is open is read out.
    <ol aria-labelledby={HEADING_ID} aria-live="polite" className="flex flex-col p-4">
      {events.map((event) => (
        <ActivityItem key={event.id} event={event} />
      ))}
    </ol>
  )
}

function ActivitySkeleton() {
  return (
    <div className="flex flex-col p-4">
      {Array.from({ length: RECENT_ACTIVITY }, (_, i) => (
        <div key={i} className="timeline-item">
          <span className="timeline-dot" />
          <span className="flex flex-1 flex-col">
            <span className="flex h-5 items-center">
              <Skeleton className="h-3.5 w-4/5" />
            </span>
            <span className="flex h-4 items-center">
              <Skeleton className="h-3 w-2/5" />
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}

export function ActivityPanel() {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy={HEADING_ID}
      header={<ActivityHeader />}
      skeleton={<ActivitySkeleton />}
      what="recent activity"
      onRetry={reset}
    >
      <ActivityList />
    </Panel>
  )
}
