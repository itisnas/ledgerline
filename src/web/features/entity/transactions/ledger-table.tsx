import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Tag } from '@/web/components/badges'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { Money } from '@/web/components/money'
import { formatLogTime } from '@/web/lib/format'
import { TRANSACTION_TYPE_LABEL } from '@/web/lib/banking-labels'
import { formatAmount } from '@/web/lib/money'
import { cn } from '@/web/lib/utils'
import type { LedgerRow } from './ledger-rows'
import { FRAME } from './ledger-search'

/*
 * The card's widths at which Reference gives way (canvas Transactions, `hide-md`), so a description seldom
 * needs a second line. Tailwind reads a class only when it is written out whole, so each is spelled in full.
 */
const REFERENCE_HIDDEN = '@max-[1040px]:hidden'
const REFERENCE_HIDDEN_WITH_BALANCE = '@max-[1120px]:hidden'

function Description({ row, onOpen }: { row: LedgerRow; onOpen?: (id: string) => void }) {
  const Arrow = row.amount > 0 ? ArrowDownLeft : ArrowUpRight

  return (
    <span className="flex items-center gap-2 font-medium whitespace-normal">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-neutral-bg text-neutral">
        <Arrow aria-hidden="true" className="size-3.5" />
      </span>
      {onOpen ? (
        <button type="button" className="row-button" onClick={() => onOpen(row.id)}>
          {row.description}
        </button>
      ) : (
        row.description
      )}
    </span>
  )
}

const BALANCE_COLUMN: DataColumn<LedgerRow> = {
  id: 'balance',
  header: 'Running balance',
  width: 130,
  className: 'text-end',
  cell: ({ balanceAfter, currency }) =>
    balanceAfter !== undefined && <span className="tabular-nums">{formatAmount(balanceAfter, currency)}</span>,
}

/** Everything but the description is as wide as its longest content, which takes what they leave. */
const columnsFor = (withBalance: boolean, onOpen?: (id: string) => void): DataColumn<LedgerRow>[] => [
  {
    id: 'at',
    header: 'Date and time',
    width: 120,
    cell: ({ at }) =>
      at ? <span className="text-ink-muted tabular-nums">{formatLogTime(at)}</span> : <Tag>Sample</Tag>,
  },
  { id: 'description', header: 'Description', cell: (row) => <Description row={row} onOpen={onOpen} /> },
  {
    id: 'type',
    header: 'Type',
    width: 124,
    cell: ({ type }) => <span className="text-ink-muted">{TRANSACTION_TYPE_LABEL[type]}</span>,
  },
  {
    id: 'account',
    header: 'Account',
    width: 110,
    cell: ({ account }) => <span className="block truncate">{account}</span>,
  },
  {
    id: 'reference',
    header: 'Reference',
    width: 140,
    className: withBalance ? REFERENCE_HIDDEN_WITH_BALANCE : REFERENCE_HIDDEN,
    cell: ({ reference }) => <span className="block truncate text-ink-muted">{reference}</span>,
  },
  {
    id: 'amount',
    header: 'Amount',
    width: 164,
    className: 'text-end',
    cell: ({ at, amount, currency }) => (
      <Money amount={amount} currency={currency} signed className={cn('flex justify-end', !at && 'text-ink-muted')} />
    ),
  },
  ...(withBalance ? [BALANCE_COLUMN] : []),
]

interface LedgerTableProps {
  rows: LedgerRow[]
  withBalance?: boolean
  /** Its rows are on their way. */
  loading?: boolean
  /** What the rows answer: once it changes, the table starts from its top. */
  asked?: string
  /** Opens a row's side sheet; a preview's sample rows have none. */
  onOpen?: (id: string) => void
}

/** Ledger lines, the latest first (canvas Transactions, TransactionsRunning). */
export function LedgerTable({ rows, withBalance = false, loading, asked, onOpen }: LedgerTableProps) {
  return (
    <div className={cn(!onOpen && !loading && 'text-ink-muted')}>
      <DataTable
        label="Transactions"
        rows={rows}
        columns={columnsFor(withBalance, onOpen)}
        frame={FRAME}
        loading={loading}
        asked={asked}
        // Without Reference, the fixed columns and a 182px description, which fits a 1024px window whose scrollbar takes
        // up room (Windows, Linux); narrower, the table scrolls sideways.
        minWidth={withBalance ? 830 : 700}
      />
    </div>
  )
}
