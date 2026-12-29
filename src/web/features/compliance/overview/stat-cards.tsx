import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { overviewStats, type OverviewStats } from '@/domain/compliance/overview-stats'
import { SLA_DAYS, type QueueTab } from '@/domain/compliance/queue'
import { firstName } from '@/domain/names'
import { meQuery } from '@/web/api/session'
import { Panel } from '@/web/components/panel'
import { StatCardSkeleton } from '@/web/components/skeletons'
import { formatDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { queueQuery } from '../api'
import { ageText } from '../queue-copy'

type StatSpec = {
  label: string
  value: (stats: OverviewStats) => number
  caption: (stats: OverviewStats) => string
  /** The queue tab the card opens, if it opens one. */
  tab?: QueueTab
  danger?: boolean
}

const inReviewCaption = ({ inReview }: OverviewStats) =>
  [
    `${inReview.yours} yours`,
    ...inReview.others.map(({ reviewer, count }) => `${count} ${firstName(reviewer.name)}’s`),
  ].join(', ')

const waitingCaption = ({ waitingOnClient: { oldest } }: OverviewStats) =>
  oldest?.infoRequestedAt
    ? `${oldest.entityName}, since ${formatDate(oldest.infoRequestedAt)}`
    : 'Nobody is waiting on a client'

const STATS: StatSpec[] = [
  {
    label: 'Unassigned',
    value: (stats) => stats.unassigned.count,
    caption: ({ unassigned }) =>
      unassigned.count ? `Oldest waiting ${ageText(unassigned.oldestDays)}` : 'Every case has a reviewer',
    tab: 'unassigned',
  },
  { label: 'In review', value: (stats) => stats.inReview.count, caption: inReviewCaption, tab: 'review' },
  { label: 'Waiting on client', value: (stats) => stats.waitingOnClient.count, caption: waitingCaption },
  {
    label: 'SLA breaches',
    value: (stats) => stats.slaBreaches,
    caption: () => `In review over ${SLA_DAYS} working days`,
    danger: true,
  },
  {
    label: 'Decided this week',
    value: ({ decidedThisWeek: { approved, rejected } }) => approved + rejected,
    caption: ({ decidedThisWeek: { approved, rejected } }) => `${approved} approved, ${rejected} rejected`,
  },
]

function StatBody({ spec }: { spec: StatSpec }) {
  const me = useSuspenseQuery(meQuery()).data
  const stats = overviewStats(useSuspenseQuery(queueQuery()).data, me.id)

  return (
    <>
      <span
        className={cn(
          'flex h-5.5 items-center text-caption font-medium',
          spec.danger ? 'text-danger' : 'text-ink-muted',
        )}
      >
        {spec.label}
      </span>
      <span className={cn('stat-value', spec.danger && 'text-danger')}>{spec.value(stats)}</span>
      <span className={cn('truncate text-table', spec.danger ? 'text-danger' : 'text-ink-muted')}>
        {spec.caption(stats)}
      </span>
    </>
  )
}

function Stat({ spec }: { spec: StatSpec }) {
  if (!spec.tab) {
    return (
      <div className="flex flex-col gap-1.5 p-4">
        <StatBody spec={spec} />
      </div>
    )
  }

  return (
    <Link to="/compliance/applications" search={{ tab: spec.tab }} className="stat-link">
      <StatBody spec={spec} />
    </Link>
  )
}

export function StatCards() {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <div className="grid grid-cols-5 gap-4">
      {STATS.map((spec) => (
        <Panel
          key={spec.label}
          label={spec.label}
          className={cn('h-30', spec.danger && 'border-danger bg-danger-bg')}
          skeleton={<StatCardSkeleton />}
          what="this count"
          onRetry={reset}
        >
          <Stat spec={spec} />
        </Panel>
      ))}
    </div>
  )
}
