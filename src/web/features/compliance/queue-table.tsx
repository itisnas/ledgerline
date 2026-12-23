import {
  columnSizingFeature,
  createColumnHelper,
  createSortedRowModel,
  FlexRender,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type Header,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Ellipsis } from 'lucide-react'
import { useMemo } from 'react'
import { RiskRating, type Country, type QueueItem } from '@/contract'
import { timeInQueue } from '@/domain/compliance-queue'
import { COUNTRIES } from '@/domain/countries'
import { RiskBadge, StatusBadge, ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { Flag } from '@/web/components/flag'
import { IconTip } from '@/web/components/icon-tip'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { formatDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from './queue-copy'
import { NOBODY } from './queue-search'
import { ReviewerAvatar } from './reviewer-avatar'
import { SlaClock } from './sla-clock'

const features = tableFeatures({
  rowSortingFeature,
  columnSizingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic, text: sortFn_text },
})

const column = createColumnHelper<typeof features, QueueItem>()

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
 * "Waiting on client") at the board's 10px padding, and the entity name takes what's left.
 */
const columnsFor = (you: string) =>
  column.columns([
    column.accessor('reference', {
      header: 'Application ID',
      size: 132,
      cell: (info) => <span className="font-mono text-primary-text">{info.getValue()}</span>,
    }),
    column.accessor('entityName', {
      header: 'Entity name',
      sortFn: 'text',
      cell: (info) => <Name item={info.row.original} />,
    }),
    column.accessor('kind', { header: 'Type', size: 172, enableSorting: false }),
    column.accessor('country', {
      header: 'Country',
      size: 64,
      enableSorting: false,
      cell: (info) => <CountryCell country={info.getValue()} />,
    }),
    column.accessor((item) => RiskRating.options.indexOf(item.risk), {
      id: 'risk',
      header: 'Risk',
      size: 104,
      sortFn: 'basic',
      cell: (info) => <RiskBadge risk={info.row.original.risk} />,
    }),
    column.accessor('submittedAt', {
      header: 'Submitted',
      size: 96,
      sortFn: 'text',
      cell: (info) => formatDate(info.getValue()),
    }),
    column.accessor((item) => timeInQueue(item), {
      id: 'age',
      header: 'Time in queue',
      size: 116,
      sortFn: 'basic',
      sortDescFirst: true,
      cell: (info) => <SlaClock days={info.getValue()} />,
    }),
    column.accessor((item) => item.reviewer ?? '', {
      id: 'assignee',
      header: 'Assignee',
      size: 124,
      sortFn: 'text',
      cell: (info) => <Assignee reviewer={info.row.original.reviewer} you={you} />,
    }),
    column.accessor((item) => STATUS_LABEL[item.status], {
      id: 'status',
      header: 'Status',
      size: 144,
      sortFn: 'text',
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    column.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      size: 108,
      cell: (info) => <Actions item={info.row.original} />,
    }),
  ])

/** The one column without a width: it takes what the others leave. The sizing feature would otherwise give it 150px. */
const FLEXIBLE = 'entityName'

const ARIA_SORT: Record<'asc' | 'desc', 'ascending' | 'descending'> = { asc: 'ascending', desc: 'descending' }

const SORT_ICON = { asc: ArrowUp, desc: ArrowDown }

function HeadCell({ header }: { header: Header<typeof features, QueueItem, unknown> }) {
  const sorted = header.column.getIsSorted()
  const Icon = sorted ? SORT_ICON[sorted] : ChevronsUpDown

  return (
    <TableHead
      style={{ width: header.column.id === FLEXIBLE ? undefined : header.column.columnDef.size }}
      className="px-2.5 first:ps-2.5"
      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
    >
      {header.column.getCanSort() ? (
        <button
          type="button"
          onClick={header.column.getToggleSortingHandler()}
          className={cn('sort-button', sorted && 'text-ink')}
        >
          <FlexRender header={header} />
          <Icon aria-hidden="true" className={cn('size-3', !sorted && 'opacity-45')} />
        </button>
      ) : (
        <FlexRender header={header} />
      )}
    </TableHead>
  )
}

/** The queue's cases (canvas CmpQueue): oldest first, and any column with a sort button sorts by it. */
export function QueueTable({ items, label, you }: { items: QueueItem[]; label: string; you: string }) {
  const columns = useMemo(() => columnsFor(you), [you])

  const table = useTable({ features, columns, data: items, initialState: { sorting: [{ id: 'age', desc: true }] } })

  return (
    // The fixed columns and the name's "Changed since review" tag need 1240px; a narrower panel scrolls the table
    // sideways rather than clip a cell.
    <Table aria-label={label} className="min-w-[1240px] table-fixed">
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} className="hover:bg-transparent">
            {group.headers.map((header) => (
              <HeadCell key={header.id} header={header} />
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getAllCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={cn('h-9 overflow-hidden px-2.5 py-0 first:ps-2.5', cell.column.id === FLEXIBLE && 'py-2')}
              >
                <FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
