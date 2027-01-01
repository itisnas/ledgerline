import { useMemo } from 'react'
import { RiskRating, type Country, type Me, type Person, type QueueItem } from '@/contract'
import { timeInQueue } from '@/domain/compliance/queue'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { RiskBadge, StatusBadge, ToneBadge } from '@/web/components/badges'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { Flag } from '@/web/components/flag'
import { formatDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { CaseActions } from './case-actions'
import { QUEUE_STATUS_LABEL } from '../queue-copy'
import { NOBODY } from './queue-search'
import { ReviewerAvatar } from '../reviewer-avatar'
import { SlaClock } from '../sla-clock'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'

/*
 * The card's widths at which columns give way, in the order the design chose (docs/decisions.md). Every column and
 * the name's 180px need 1240px; without Type, 1068px; without Country and Submitted too, 908px. Narrower than that,
 * Application ID goes, Assignee shows only the avatar and the name's tag shortens, so the rest fit down to 1024px.
 * Tailwind reads a class only when it is written out whole, so each is spelled in full.
 */
const TYPE_HIDDEN = '@max-[1240px]:hidden'
const COUNTRY_AND_SUBMITTED_HIDDEN = '@max-[1068px]:hidden'
const ID_HIDDEN = '@max-[908px]:hidden'
/** Still read by screen readers once the narrowest card hides it. */
const NARROWEST_SPOKEN = '@max-[908px]:sr-only'

/** The reviewer and their avatar, or Unassigned. */
function Assignee({ reviewer, you }: { reviewer: Person | undefined; you: string }) {
  if (!reviewer) return <span className="text-ink-muted">{NOBODY}</span>

  return (
    <span className="flex items-center gap-1.5">
      <ReviewerAvatar reviewer={reviewer} you={you} />
      <span className={cn('truncate', NARROWEST_SPOKEN)}>{reviewer.name}</span>
    </span>
  )
}

function CountryCell({ country }: { country: Country | undefined }) {
  if (!country) return null

  return (
    <span className="flex items-center gap-1.5">
      <Flag flag={COUNTRIES[country].flag} />
      <abbr title={COUNTRIES[country].name} className="no-underline">
        {COUNTRIES[country].short}
      </abbr>
    </span>
  )
}

function Name({ item }: { item: QueueItem }) {
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="max-w-full truncate font-medium">{item.entityName}</span>
      {item.changedFields > 0 && (
        <ToneBadge tone="info">
          Changed<span className={NARROWEST_SPOKEN}> since review</span>
        </ToneBadge>
      )}
    </span>
  )
}

/**
 * The canvas's columns: each that must show whole is as wide as its longest content ("Fund or holding company",
 * "Waiting on client") at the board's 10px padding, and the entity name, without a width, takes what's left.
 */
const columnsFor = (me: Me): DataColumn<QueueItem>[] => [
  {
    id: 'reference',
    header: 'Application ID',
    width: 132,
    className: ID_HIDDEN,
    sortBy: (item) => item.reference,
    cell: (item) => <span className="font-mono text-primary-text">{item.reference}</span>,
  },
  { id: 'entityName', header: 'Entity name', sortBy: (item) => item.entityName, cell: (item) => <Name item={item} /> },
  {
    id: 'kind',
    header: 'Type',
    width: 172,
    className: TYPE_HIDDEN,
    cell: (item) => item.kind && ENTITY_KIND_LABEL[item.kind],
  },
  {
    id: 'country',
    header: 'Country',
    width: 64,
    className: COUNTRY_AND_SUBMITTED_HIDDEN,
    cell: (item) => <CountryCell country={item.country} />,
  },
  {
    id: 'risk',
    header: 'Risk',
    width: 104,
    sortBy: (item) => RiskRating.options.indexOf(item.risk),
    descendingFirst: true,
    cell: (item) => <RiskBadge risk={item.risk} />,
  },
  {
    id: 'submittedAt',
    header: 'Submitted',
    width: 96,
    className: COUNTRY_AND_SUBMITTED_HIDDEN,
    sortBy: (item) => item.submittedAt,
    cell: (item) => formatDate(item.submittedAt),
  },
  {
    id: 'age',
    header: 'Time in queue',
    width: 116,
    sortBy: timeInQueue,
    descendingFirst: true,
    cell: (item) => <SlaClock days={timeInQueue(item)} />,
  },
  {
    id: 'assignee',
    header: 'Assignee',
    width: 124,
    // Down to its header and sort icon once only the avatar shows; DataTable sets the width inline, so this must win.
    className: '@max-[908px]:w-25!',
    sortBy: (item) => item.reviewer?.name ?? '',
    cell: (item) => <Assignee reviewer={item.reviewer} you={me.id} />,
  },
  {
    id: 'status',
    header: 'Status',
    width: 144,
    sortBy: (item) => QUEUE_STATUS_LABEL[item.status],
    cell: (item) => <StatusBadge status={QUEUE_STATUS_LABEL[item.status]} />,
  },
  {
    id: 'actions',
    header: 'Actions',
    headerHidden: true,
    width: 108,
    cell: (item) => <CaseActions item={item} me={me} />,
  },
]

interface QueueTableProps {
  items: QueueItem[]
  label: string
  me: Me
}

/** The queue's cases (canvas CmpQueue): oldest first, and any column with a sort button sorts by it. */
export function QueueTable({ items, label, me }: QueueTableProps) {
  const columns = useMemo(() => columnsFor(me), [me])

  return (
    // The narrowest set of columns and a 120px name need 692px; a narrower card scrolls the table sideways rather
    // than clip a cell.
    <DataTable
      label={label}
      rows={items}
      columns={columns}
      initialSort={{ column: 'age', descending: true }}
      minWidth={692}
    />
  )
}
