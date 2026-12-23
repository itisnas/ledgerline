import { Ellipsis } from 'lucide-react'
import { useMemo } from 'react'
import { RiskRating, type Country, type QueueItem } from '@/contract'
import { timeInQueue } from '@/domain/compliance-queue'
import { COUNTRIES } from '@/domain/countries'
import { RiskBadge, StatusBadge, ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { Flag } from '@/web/components/flag'
import { IconTip } from '@/web/components/icon-tip'
import { formatDate } from '@/web/lib/format'
import { STATUS_LABEL } from './queue-copy'
import { NOBODY } from './queue-search'
import { ReviewerAvatar } from './reviewer-avatar'
import { SlaClock } from './sla-clock'

/** Claiming a case arrives in slice 3.3, and opening it in 3.4; until then the buttons say so. */
function Actions({ item }: { item: QueueItem }) {
  if (item.status === 'Submitted' && !item.reviewer) {
    return (
      <span className="flex justify-end gap-1">
        <IconTip label="Claiming arrives in slice 3.3.">
          <Button variant="secondary" size="sm" disabled focusableWhenDisabled>
            Claim
          </Button>
        </IconTip>
        <IconTip label="More actions arrive in slice 3.3.">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled
            focusableWhenDisabled
            aria-label={`More actions for ${item.entityName}`}
          >
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
        </IconTip>
      </span>
    )
  }

  return (
    <span className="flex justify-end">
      <IconTip label="The review workspace arrives in slice 3.4.">
        <Button variant="tertiary" size="sm" disabled focusableWhenDisabled>
          Open
        </Button>
      </IconTip>
    </span>
  )
}

/** The reviewer and their avatar, or Unassigned. */
function Assignee({ reviewer, you }: { reviewer: string | undefined; you: string }) {
  if (!reviewer) return <span className="text-ink-muted">{NOBODY}</span>

  return (
    <span className="flex items-center gap-1.5">
      <ReviewerAvatar reviewer={reviewer} you={you} />
      <span className="truncate">{reviewer}</span>
    </span>
  )
}

function CountryCell({ country }: { country: Country | undefined }) {
  if (!country) return null

  return (
    <span className="flex items-center gap-1.5">
      <Flag flag={COUNTRIES[country].flag} />
      <abbr title={country} className="no-underline">
        {COUNTRIES[country].short}
      </abbr>
    </span>
  )
}

function Name({ item }: { item: QueueItem }) {
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="max-w-full truncate font-medium">{item.entityName}</span>
      {item.changedFields > 0 && <ToneBadge tone="info">Changed since review</ToneBadge>}
    </span>
  )
}

/**
 * The canvas's columns: each that must show whole is as wide as its longest content ("Fund or holding company",
 * "Waiting on client") at the board's 10px padding, and the entity name, without a width, takes what's left.
 */
const columnsFor = (you: string): DataColumn<QueueItem>[] => [
  {
    id: 'reference',
    header: 'Application ID',
    width: 132,
    sortBy: (item) => item.reference,
    cell: (item) => <span className="font-mono text-primary-text">{item.reference}</span>,
  },
  { id: 'entityName', header: 'Entity name', sortBy: (item) => item.entityName, cell: (item) => <Name item={item} /> },
  { id: 'kind', header: 'Type', width: 172, cell: (item) => item.kind },
  { id: 'country', header: 'Country', width: 64, cell: (item) => <CountryCell country={item.country} /> },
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
    sortBy: (item) => item.reviewer ?? '',
    cell: (item) => <Assignee reviewer={item.reviewer} you={you} />,
  },
  {
    id: 'status',
    header: 'Status',
    width: 144,
    sortBy: (item) => STATUS_LABEL[item.status],
    cell: (item) => <StatusBadge status={STATUS_LABEL[item.status]} />,
  },
  { id: 'actions', header: 'Actions', headerHidden: true, width: 108, cell: (item) => <Actions item={item} /> },
]

/** The queue's cases (canvas CmpQueue): oldest first, and any column with a sort button sorts by it. */
export function QueueTable({ items, label, you }: { items: QueueItem[]; label: string; you: string }) {
  const columns = useMemo(() => columnsFor(you), [you])

  return (
    // The fixed columns and the name's "Changed since review" tag need 1240px; a narrower panel scrolls the table
    // sideways rather than clip a cell.
    <DataTable
      label={label}
      rows={items}
      columns={columns}
      initialSort={{ column: 'age', descending: true }}
      minWidth={1240}
    />
  )
}
