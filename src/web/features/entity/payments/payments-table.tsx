import { Link } from '@tanstack/react-router'
import { COUNTRY, PAYMENT_KIND } from '@/contract'
import { Layers } from 'lucide-react'
import type { ReactNode } from 'react'
import { otherTotals, payeeCount } from '@/domain/banking/payments'
import { StatusBadge, Tag } from '@/web/components/badges'
import { DataTable, type DataColumn, type DataTableSort, type SubRows } from '@/web/components/data-table'
import { Money } from '@/web/components/money'
import { currencyCount, formatDate, formatUkTime, isIban, maskedIban, plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { otherAmounts, rowsInBatch, type PaymentRow } from './payment-rows'
import { FRAME } from './payments-search'

/*
 * The card's widths at which a column gives way (canvas Payments, `hide-lg` and `hide-md`), so what is left shows whole.
 * Tailwind reads a class only when it is written out whole, so each is spelled in full.
 */
const ADDRESS_HIDDEN = '@max-[1100px]:hidden'
const REFERENCE_HIDDEN = '@max-[1000px]:hidden'
const BANK_AND_CREATED_HIDDEN = '@max-[880px]:hidden'

const NONE = <span className="text-ink-muted">—</span>

interface TwoLinesProps {
  below: ReactNode
  className?: string
  children: ReactNode
}

/** A cell's two lines, the second muted (canvas `.two`). */
function TwoLines({ below, className, children }: TwoLinesProps) {
  return (
    <span className={cn('flex flex-col leading-4', className)}>
      {children}
      <span className="truncate text-caption text-ink-muted">{below}</span>
    </span>
  )
}

function Id({ row }: { row: PaymentRow }) {
  if (row.kind === PAYMENT_KIND.single && !row.createdAt) return <Tag>Sample</Tag>

  return (
    <span className={cn('font-mono text-caption', row.kind === 'in_batch' && 'ps-2.5 text-ink-muted')}>{row.id}</span>
  )
}

interface SheetLinkProps {
  entityId: string
  paymentId: string
  /** What it is called, when its text alone doesn't say. */
  label?: string
  children: ReactNode
}

/** Opens a payment's side sheet over the table. Resting on it, or moving focus to it, asks for the payment first. */
function SheetLink({ entityId, paymentId, label, children }: SheetLinkProps) {
  return (
    <Link
      from="/entities/$entityId/payments/"
      to="/entities/$entityId/payments"
      params={{ entityId }}
      search={(latest) => ({ ...latest, payment: paymentId })}
      replace
      resetScroll={false}
      aria-label={label}
      className="row-button"
    >
      {children}
    </Link>
  )
}

/** A sample has no `entityId`, so nothing to open. */
function Payee({ row, entityId }: { row: PaymentRow; entityId?: string }) {
  if (row.kind === 'in_batch') return <span className="block leading-4 whitespace-normal">{row.payee}</span>

  if (row.kind === PAYMENT_KIND.single) {
    return (
      <span className="block leading-4 font-medium whitespace-normal">
        {entityId ? (
          <SheetLink entityId={entityId} paymentId={row.id}>
            {row.payee}
          </SheetLink>
        ) : (
          row.payee
        )}
      </span>
    )
  }

  const payments = plural(row.payments.length, 'payment')

  return (
    <TwoLines below={`Bulk batch · ${row.createdBy.name}`}>
      <span className="flex items-center gap-1.5 font-medium">
        <Layers aria-hidden="true" className="size-3.5 text-ink-muted" />
        {entityId ? (
          <SheetLink entityId={entityId} paymentId={row.id} label={`${payments} in ${row.id}`}>
            {payments}
          </SheetLink>
        ) : (
          payments
        )}
      </span>
    </TwoLines>
  )
}

/** A payee's bank details: an IBAN by its ends, a shorter account number whole. */
function BankAccount({ row }: { row: PaymentRow }) {
  if (row.kind === PAYMENT_KIND.bulk || !row.payeeAccount) return NONE

  const account = isIban(row.payeeAccount) ? maskedIban(row.payeeAccount) : row.payeeAccount

  return <span className="font-mono text-caption text-ink-muted">{account}</span>
}

function Amount({ row }: { row: PaymentRow }) {
  if (row.kind !== PAYMENT_KIND.bulk)
    return <Money amount={row.amount} currency={row.currency} className="flex justify-end" />

  const total = <Money amount={row.amount} currency={row.currency} flag={false} />
  const others = otherAmounts(row)
  if (!others) return total

  return (
    <TwoLines below={<span className="tabular-nums">{others}</span>} className="items-end">
      {total}
    </TwoLines>
  )
}

function Address({ row }: { row: PaymentRow }) {
  if (row.kind === PAYMENT_KIND.bulk) return <span className="text-ink-muted">{plural(payeeCount(row), 'payee')}</span>

  return (
    <TwoLines below={row.country === COUNTRY.GB ? COUNTRIES.GB.short : row.country}>
      <span className="truncate">{row.city}</span>
    </TwoLines>
  )
}

const conversionOf = (row: PaymentRow) =>
  row.kind === PAYMENT_KIND.bulk ? currencyCount(otherTotals(row).length + 1) : `${row.fromCurrency} → ${row.currency}`

function FromTo({ row }: { row: PaymentRow }) {
  return (
    <TwoLines below={conversionOf(row)}>
      <span className="truncate">{row.account}</span>
    </TwoLines>
  )
}

function Status({ row }: { row: PaymentRow }) {
  // Approved with its batch, so it has no status of its own yet.
  if (row.kind === 'in_batch') return <span className="text-caption text-ink-muted">In batch</span>

  const badge = <StatusBadge status={STATUS_LABEL[row.status]} className="self-start" />
  if (row.kind === PAYMENT_KIND.bulk || !row.scheduledFor) return badge

  return <TwoLines below={`for ${formatDate(row.scheduledFor)}`}>{badge}</TwoLines>
}

function Created({ row }: { row: PaymentRow }) {
  // Its batch's row says when.
  if (row.kind === 'in_batch') return null
  if (!row.createdAt) return NONE

  return (
    <TwoLines below={formatUkTime(row.createdAt)} className="tabular-nums">
      {formatDate(row.createdAt)}
    </TwoLines>
  )
}

/**
 * Everything but the payee is as wide as its longest content; the payee takes what they leave, on up to two lines. One
 * that sorts has the API's name for it as its id.
 */
const columnsFor = (entityId?: string): DataColumn<PaymentRow>[] => [
  {
    id: 'id',
    header: 'ID',
    width: 102,
    sortable: true,
    cell: (row) => <Id row={row} />,
  },
  { id: 'payee', header: 'Payee', cell: (row) => <Payee row={row} entityId={entityId} /> },
  {
    id: 'bank',
    header: 'IBAN or account',
    width: 150,
    className: BANK_AND_CREATED_HIDDEN,
    cell: (row) => <BankAccount row={row} />,
  },
  {
    id: 'amount',
    header: 'Amount',
    width: 142,
    // A batch's second line runs up to 40px into the column before it: a dash under IBAN or account or, in a narrow
    // card, the end of the payee's, which `minWidth` keeps clear.
    className: 'overflow-visible text-end',
    sortable: true,
    descendingFirst: true,
    cell: (row) => <Amount row={row} />,
  },
  {
    id: 'address',
    header: 'Address',
    width: 102,
    className: ADDRESS_HIDDEN,
    cell: (row) => <Address row={row} />,
  },
  { id: 'from', header: 'From → To', width: 100, cell: (row) => <FromTo row={row} /> },
  {
    id: 'reference',
    header: 'Reference',
    width: 124,
    className: REFERENCE_HIDDEN,
    cell: ({ reference }) => <span className="block truncate text-ink-muted">{reference}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    width: 152,
    sortable: true,
    cell: (row) => <Status row={row} />,
  },
  {
    id: 'createdAt',
    header: 'Created',
    width: 84,
    className: BANK_AND_CREATED_HIDDEN,
    sortable: true,
    descendingFirst: true,
    cell: (row) => <Created row={row} />,
  },
]

/** A batch opens to its payments (canvas Payments). */
const IN_BATCH: SubRows<PaymentRow> = {
  of: rowsInBatch,
  labelOf: ({ id }) => `Payments in ${id}`,
  showAll: (count) => `Show all ${plural(count, 'payment')}`,
}

/** A preview's few samples have no order to change. */
const SAMPLE_COLUMNS = columnsFor().map((column) => ({ ...column, sortable: false }))

interface PaymentsTableProps {
  label: string
  rows: PaymentRow[]
  /** Its rows are on their way. */
  loading?: boolean
  /** What the rows answer: once it changes, the table starts from its top. */
  asked?: string
  sort?: DataTableSort
  /** Left out, the rows are a sample. */
  onSort?: (sort?: DataTableSort) => void
  /** Whose payments they are, so that each row opens its side sheet. */
  entityId?: string
}

/** A page of an entity's payments, in the order the API sorted them (canvas Payments). */
export function PaymentsTable({ label, rows, loading, asked, sort, onSort, entityId }: PaymentsTableProps) {
  return (
    <div className={cn(!onSort && 'text-ink-muted')}>
      <DataTable
        label={label}
        rows={rows}
        columns={onSort ? columnsFor(entityId) : SAMPLE_COLUMNS}
        subRows={IN_BATCH}
        frame={FRAME}
        loading={loading}
        asked={asked}
        serverSort={onSort && { sort, onSort }}
        tall
        // The columns that always show, and 184px for a batch's uploader and the amounts beside it; narrower, the table
        // scrolls sideways.
        minWidth={680}
      />
    </div>
  )
}
