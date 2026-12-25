import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { z } from 'zod'
import type { QueueItem } from '@/contract'
import {
  overviewStats,
  SLA_DAYS,
  type QueueTab,
  resubmitted,
  reviewsOf,
  timeInQueue,
  type OverviewStats,
} from '@/domain/compliance/queue'
import { meQuery } from '@/web/api/session'
import { RiskBadge, StatusBadge, Tag, ToneBadge } from '@/web/components/badges'
import { buttonVariants } from '@/web/components/button-variants'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useBoundField } from '@/web/components/form-context'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { SearchInput } from '@/web/components/search-input'
import { SkeletonLine, StatCardSkeleton } from '@/web/components/skeletons'
import { formatDate, formatDateTime, formatLongDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { queueQuery } from './api'
import { ageText, STATUS_LABEL } from './queue-copy'
import { ReviewerAvatar } from './reviewer-avatar'
import { ClientWait, SlaClock } from './sla-clock'
import { fieldsChanged } from './changes-copy'

const SEARCH_LABEL = 'Search applications by name or ID'

/** The search field bound to its form field. The search takes any text, so it has no error to show. */
function BoundSearch() {
  const { name, value, onChange, onBlur } = useBoundField<string>()

  return (
    <SearchInput
      name={name}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      aria-label={SEARCH_LABEL}
      placeholder={SEARCH_LABEL}
      className="w-80"
    />
  )
}

/** Any text: the queue finds what matches. */
const SearchFields = z.object({ q: z.string() })

/** Searching opens the queue on what matches; an empty search opens it as it is. */
function QueueSearchForm() {
  const navigate = useNavigate()
  const form = useAppForm({
    defaultValues: { q: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SearchFields },
    onSubmit: ({ value }) => {
      const q = value.q.trim()

      return navigate({ to: '/compliance/applications', search: q ? { q } : {} })
    },
  })

  return (
    <div role="search">
      <form.AppForm>
        <form.Form>
          <form.AppField name="q">{() => <BoundSearch />}</form.AppField>
        </form.Form>
      </form.AppForm>
    </div>
  )
}

function Header() {
  const me = useSuspenseQuery(meQuery()).data
  // Read once, so the heading's day holds still while the page re-renders.
  const [today] = useState(() => new Date())

  const actions = (
    <div className="flex items-center gap-2">
      <QueueSearchForm />
      <Link to="/compliance/applications" className={buttonVariants()}>
        Open the queue
      </Link>
    </div>
  )

  return (
    <PageHeader
      title="Overview"
      subtitle={`${formatLongDate(today)} · ${[me.name, me.title].filter(Boolean).join(', ')}`}
      actions={actions}
    />
  )
}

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
    ...inReview.others.map(({ reviewer, count }) => `${count} ${reviewer.split(' ')[0]}’s`),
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
  const stats = overviewStats(useSuspenseQuery(queueQuery()).data, me.name)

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

function StatCards() {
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

/** A case's first letter on a brass tile (canvas `.sw-tile`, 32px). */
function CaseTile({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 place-items-center rounded-lg bg-brass-tint text-table font-semibold text-warning"
    >
      {name.charAt(0)}
    </span>
  )
}

function CaseName({ item }: { item: QueueItem }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate text-table font-medium">{item.entityName}</span>
      <span className="truncate font-mono text-caption text-ink-muted">{item.reference}</span>
    </span>
  )
}

/** What the time column says: requests waiting on the client, or the working days in the queue. */
function CaseTime({ item }: { item: QueueItem }) {
  if (item.status === 'More information needed' && item.infoRequestedAt) {
    return <ClientWait requests={item.openRequests} since={item.infoRequestedAt} />
  }

  return <SlaClock days={timeInQueue(item)} />
}

/**
 * A list as wide as its columns need: narrower panels scroll it sideways rather than clip a column, and the keyboard
 * can scroll it too. It is the container its columns' queries read, so a column gives way by the card's width,
 * whatever the window's.
 */
function ScrollList({ label, minWidth, children }: { label: string; minWidth: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={`${label} list`} tabIndex={0} className="scroll-region @container">
      <div className={minWidth}>{children}</div>
    </div>
  )
}

/** A list's column name, and the class that hides it with its column when the card is too narrow. */
type ListColumn = { name: string; className?: string }

function ListHead({ grid, columns }: { grid: string; columns: ListColumn[] }) {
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

/** A list card's header. The count arrives with the list, so it never holds the header back. */
function CardHeader({
  id,
  title,
  count,
  children,
}: {
  id: string
  title: string
  count?: number
  children: ReactNode
}) {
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

function ListSkeleton({ grid }: { grid: string }) {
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

// Every column and a 134px name need 900px; a narrower card lets Type go, and the rest need 684px.
const MY_GRID =
  'grid-cols-[32px_minmax(0,1fr)_200px_104px_168px_150px] @max-[900px]:grid-cols-[32px_minmax(0,1fr)_104px_168px_150px]'
const MY_TYPE_HIDDEN = '@max-[900px]:hidden'
const MY_HEADING = 'my-reviews'

function MyReviewsList() {
  const me = useSuspenseQuery(meQuery()).data
  const mine = reviewsOf(useSuspenseQuery(queueQuery()).data, me.name)

  if (!mine.length) return <PanelEmpty title="Nothing is assigned to you." />

  return (
    <ScrollList label="My reviews" minWidth="min-w-171">
      <ListHead
        grid={MY_GRID}
        columns={[
          { name: 'Application' },
          { name: 'Type', className: MY_TYPE_HIDDEN },
          { name: 'Risk' },
          { name: 'Time in queue' },
          { name: 'Status' },
        ]}
      />
      <ul aria-label="My reviews">
        {mine.map((item) => (
          <li key={item.id} className={cn('list-row', MY_GRID)}>
            <CaseTile name={item.entityName} />
            <CaseName item={item} />
            <span className={cn('truncate text-table', MY_TYPE_HIDDEN)}>{item.kind}</span>
            <span>
              <RiskBadge risk={item.risk} />
            </span>
            <CaseTime item={item} />
            <span>
              <StatusBadge status={STATUS_LABEL[item.status]} />
            </span>
          </li>
        ))}
      </ul>
    </ScrollList>
  )
}

function MyReviews() {
  const { reset } = useQueryErrorResetBoundary()
  const me = useSuspenseQuery(meQuery()).data
  const { data } = useQuery(queueQuery())
  const header = (
    <CardHeader id={MY_HEADING} title="My reviews" count={data && reviewsOf(data, me.name).length}>
      <Link to="/compliance/applications" search={{ tab: 'mine' }} className="link text-table">
        View all
      </Link>
    </CardHeader>
  )

  return (
    <Panel
      labelledBy={MY_HEADING}
      header={header}
      skeleton={<ListSkeleton grid={MY_GRID} />}
      what="your reviews"
      onRetry={reset}
    >
      <MyReviewsList />
    </Panel>
  )
}

// Every column and a 122px name need 768px; a narrower card lets the date go, and the rest need 552px.
const RESUBMITTED_GRID =
  'grid-cols-[32px_minmax(0,1fr)_200px_150px_168px] @max-[768px]:grid-cols-[32px_minmax(0,1fr)_150px_168px]'
const RESUBMITTED_DATE_HIDDEN = '@max-[768px]:hidden'
const RESUBMITTED_HEADING = 'resubmitted'

function ResubmittedList() {
  const me = useSuspenseQuery(meQuery()).data
  const cases = resubmitted(useSuspenseQuery(queueQuery()).data)

  if (!cases.length) return <PanelEmpty title="No application has come back from its client." />

  return (
    <ScrollList label="Recently resubmitted" minWidth="min-w-138">
      <ListHead
        grid={RESUBMITTED_GRID}
        columns={[
          { name: 'Application' },
          { name: 'Resubmitted', className: RESUBMITTED_DATE_HIDDEN },
          { name: 'Changes' },
          { name: 'Reviewer' },
        ]}
      />
      <ul aria-label="Recently resubmitted">
        {cases.map((item) => (
          <li key={item.id} className={cn('list-row', RESUBMITTED_GRID)}>
            <CaseTile name={item.entityName} />
            <CaseName item={item} />
            <span className={cn('truncate text-table', RESUBMITTED_DATE_HIDDEN)}>
              {item.resubmittedAt && formatDateTime(item.resubmittedAt)}
            </span>
            <span>
              <ToneBadge tone="info">{fieldsChanged(item.changedFields)}</ToneBadge>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              {item.reviewer && <ReviewerAvatar reviewer={item.reviewer} you={me.name} />}
              <span className="truncate text-table">{item.reviewer}</span>
            </span>
          </li>
        ))}
      </ul>
    </ScrollList>
  )
}

function Resubmitted() {
  const { reset } = useQueryErrorResetBoundary()
  const { data } = useQuery(queueQuery())
  const header = (
    <CardHeader id={RESUBMITTED_HEADING} title="Recently resubmitted" count={data && resubmitted(data).length}>
      <span className="text-caption text-ink-muted">
        Resubmissions return to their reviewer, with the changed fields marked.
      </span>
    </CardHeader>
  )

  return (
    <Panel
      labelledBy={RESUBMITTED_HEADING}
      header={header}
      skeleton={<ListSkeleton grid={RESUBMITTED_GRID} />}
      what="resubmissions"
      onRetry={reset}
    >
      <ResubmittedList />
    </Panel>
  )
}

/** The compliance console's home (canvas CmpOverview): the queue at a glance, then the cases on your desk. */
export function OverviewPage() {
  return (
    <>
      <Header />
      <StatCards />
      <MyReviews />
      <Resubmitted />
    </>
  )
}
