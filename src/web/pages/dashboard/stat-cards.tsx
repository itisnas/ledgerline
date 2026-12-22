import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { entitiesQuery } from '@/web/api/entities'
import type { Entity } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { Panel, Skeleton } from '@/web/components/panel'
import type { Status } from '@/web/lib/status'
import { plural } from '@/web/lib/format'
import { workingDaysSince } from '@/domain/working-days'
import { matches, type EntityFilter } from './filters'

type CardSpec = {
  filter: EntityFilter
  label: string
  /** The line under the count, from the entities the card counts. */
  caption: (counted: Entity[]) => string
  /** Shown beside the label while the count is above 0. */
  badge?: Status
}

function requestsOf(entity: Entity) {
  if (entity.openRequests === undefined) throw new Error(`${entity.name} needs information but has no open requests`)

  return entity.openRequests
}

const CARDS: CardSpec[] = [
  {
    filter: 'live',
    label: 'Live entities',
    caption: (counted) => `Including ${plural(counted.filter((e) => e.parentId).length, 'sub-account')}`,
  },
  {
    filter: 'in-progress',
    label: 'Applications in progress',
    caption: (counted) => counted.map((e) => e.name).join(', '),
  },
  {
    filter: 'in-review',
    label: 'In compliance review',
    // An application in review is unchanged since it was submitted, so its last update is the submission.
    caption: (counted) => counted.map((e) => `${e.name} · ${plural(workingDaysSince(e.updatedAt), 'working day')}`).join(', '),
  },
  {
    filter: 'action-required',
    label: 'Action required',
    caption: (counted) => counted.map((e) => `${e.name} needs ${plural(requestsOf(e), 'item')} from you`).join(', '),
    badge: 'Action required',
  },
]

type StatCardsProps = {
  filter: EntityFilter | null
  onFilter: (filter: EntityFilter | null) => void
}

export function StatCards({ filter, onFilter }: StatCardsProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <div className="grid grid-cols-4 gap-4">
      {CARDS.map((card) => (
        <Panel key={card.filter} label={card.label} className="h-[120px]" skeleton={<StatSkeleton />} what="this count" onRetry={reset}>
          <StatCard
            card={card}
            pressed={filter === card.filter}
            onToggle={() => onFilter(filter === card.filter ? null : card.filter)}
          />
        </Panel>
      ))}
    </div>
  )
}

function StatCard({ card, pressed, onToggle }: { card: CardSpec; pressed: boolean; onToggle: () => void }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const counted = entities.filter((entity) => matches(entity, card.filter))

  return (
    <button type="button" aria-pressed={pressed} onClick={onToggle} className="stat-card">
      <span className="flex h-[22px] items-center justify-between text-caption font-medium text-ink-muted">
        {card.label}
        {/* The card's label already says this; the badge only draws the eye. */}
        {card.badge && counted.length > 0 && <span aria-hidden="true"><StatusBadge status={card.badge} /></span>}
      </span>
      <span className="stat-value">
        {counted.length}
      </span>
      <span className="h-4 truncate text-caption text-ink-muted">
        {card.caption(counted)}
      </span>
    </button>
  )
}

function StatSkeleton() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span className="flex h-[22px] items-center">
        <Skeleton className="h-3 w-[90px]" />
      </span>
      <span className="flex h-9 items-center">
        <Skeleton className="h-7 w-10" />
      </span>
      <span className="flex h-4 items-center">
        <Skeleton className="h-3 w-[140px]" />
      </span>
    </div>
  )
}
