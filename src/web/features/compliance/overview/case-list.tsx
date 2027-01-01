import type { ReactNode } from 'react'
import { APPLICATION_STATUS, type QueueItem } from '@/contract'
import { timeInQueue } from '@/domain/compliance/queue'
import { Tag } from '@/web/components/badges'
import { SkeletonLine } from '@/web/components/skeletons'
import { cn } from '@/web/lib/utils'
import { ClientWait, SlaClock } from '../sla-clock'

/** A case's first letter on a brass tile (canvas `.sw-tile`, 32px). */
export function CaseTile({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 place-items-center rounded-lg bg-brass-tint text-table font-semibold text-warning"
    >
      {name.charAt(0)}
    </span>
  )
}

export function CaseName({ item }: { item: QueueItem }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate text-table font-medium">{item.entityName}</span>
      <span className="truncate font-mono text-caption text-ink-muted">{item.reference}</span>
    </span>
  )
}

/** What the time column says: requests waiting on the client, or the working days in the queue. */
export function CaseTime({ item }: { item: QueueItem }) {
  if (item.status === APPLICATION_STATUS.more_information_needed && item.infoRequestedAt) {
    return <ClientWait requests={item.openRequests} since={item.infoRequestedAt} />
  }

  return <SlaClock days={timeInQueue(item)} />
}

interface ScrollListProps {
  label: string
  minWidth: string
  children: ReactNode
}

/**
 * A list as wide as its columns need: narrower panels scroll it sideways rather than clip a column, and the keyboard
 * can scroll it too. It is the container its columns' queries read, so a column gives way by the card's width,
 * whatever the window's.
 */
export function ScrollList({ label, minWidth, children }: ScrollListProps) {
  return (
    <div role="region" aria-label={`${label} list`} tabIndex={0} className="scroll-region @container">
      <div className={minWidth}>{children}</div>
    </div>
  )
}

/** A list's column name, and the class that hides it with its column when the card is too narrow. */
type ListColumn = { name: string; className?: string }

export function ListHead({ grid, columns }: { grid: string; columns: ListColumn[] }) {
  return (
    <div aria-hidden="true" className={cn('list-head', grid)}>
      <span />
      {columns.map((column) => (
        <span key={column.name} className={column.className}>
          {column.name}
        </span>
      ))}
    </div>
  )
}

interface CardHeaderProps {
  id: string
  title: string
  count?: number
  children: ReactNode
}

/** A list card's header. The count arrives with the list, so it never holds the header back. */
export function CardHeader({ id, title, count, children }: CardHeaderProps) {
  return (
    <div className="card-header">
      <h2 id={id} className="flex items-center gap-2 text-section font-semibold">
        {title}
        {count !== undefined && <Tag>{count}</Tag>}
      </h2>
      {children}
    </div>
  )
}

export function ListSkeleton({ grid }: { grid: string }) {
  return (
    <>
      <div className={cn('list-head', grid)}>
        <SkeletonLine size="caption" className="w-16" />
      </div>
      {[1, 2].map((row) => (
        <div key={row} className={cn('list-row', grid)}>
          <span className="size-8 rounded-lg bg-skeleton" />
          <span className="flex flex-col gap-0.5">
            <SkeletonLine className="w-32" />
            <SkeletonLine size="caption" className="w-24" />
          </span>
        </div>
      ))}
    </>
  )
}
