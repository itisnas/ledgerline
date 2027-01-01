import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { linkOptions } from '@tanstack/react-router'
import { ListFilter } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import type { Account, TransactionLine } from '@/contract'
import { ButtonLink } from '@/web/components/button-link'
import { Money } from '@/web/components/money'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { TableCell, TableRow } from '@/web/components/table'
import { formatLogTime } from '@/web/lib/format'
import { cn, times } from '@/web/lib/utils'
import { TRANSACTION_TYPE_LABEL } from '@/web/lib/banking-labels'
import { LATEST_LINES, latestTransactionsQuery } from '../api'
import { ExportLedger } from '../transactions/export-ledger'
import { useUnsavedTransfers } from '../transfer/transfers'
import { COLUMNS, REFERENCE_HIDDEN } from './transaction-columns'
import { TransactionsTable } from './transactions-table'
import { UnsavedRow, type UnsavedRowProps } from './unsaved-row'
import { useAccount, type AccountProps } from './use-account'

function TransactionRow({ transaction }: { transaction: TransactionLine }) {
  return (
    <TableRow>
      <TableCell className="text-ink-muted tabular-nums">{formatLogTime(transaction.at)}</TableCell>
      <TableCell className="font-medium">{transaction.description}</TableCell>
      <TableCell className="text-ink-muted">{TRANSACTION_TYPE_LABEL[transaction.type]}</TableCell>
      <TableCell className={cn('truncate text-ink-muted', REFERENCE_HIDDEN)}>{transaction.reference}</TableCell>
      <TableCell className="text-end">
        {/* A block, not inline on the text's baseline, so the flag sits in the row's middle, where its skeleton bar is. */}
        <Money amount={transaction.amount} currency={transaction.currency} signed className="flex justify-end" />
      </TableCell>
    </TableRow>
  )
}

/** A ledger with nothing in it: one row as tall as six, the empty state's (and, before it, its skeleton's). */
function NothingRow({ children }: { children?: ReactNode }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={COLUMNS.length} className="h-66 text-center text-ink-muted">
        {children}
      </TableCell>
    </TableRow>
  )
}

interface TransactionRowsProps {
  entityId: string
  account: Account
  unsaved: UnsavedRowProps['transfer'][]
  onAnswered: () => void
}

/** The account's latest lines, the newest first, with any transfer not saved yet in its place among the lines. */
function TransactionRows({ entityId, account, unsaved, onAnswered }: TransactionRowsProps) {
  const { data: latest } = useSuspenseQuery(latestTransactionsQuery(entityId, account.id))

  const rows = [
    ...unsaved.map((transfer) => ({
      at: transfer.line.at,
      row: <UnsavedRow key={transfer.id} transfer={transfer} onAnswered={onAnswered} />,
    })),
    ...latest.items.map((transaction) => ({
      at: transaction.at,
      row: <TransactionRow key={transaction.id} transaction={transaction} />,
    })),
  ].sort((first, second) => second.at.localeCompare(first.at))

  return (
    <TransactionsTable
      label={`Transactions in ${account.name}`}
      rows={rows.length === 0 ? <NothingRow>No transactions yet</NothingRow> : rows.map(({ row }) => row)}
    />
  )
}

function SkeletonRow() {
  return (
    <TableRow>
      {COLUMNS.map((column) => (
        <TableCell key={column.header} className={column.hide}>
          <Skeleton className="h-3 w-3/4" />
        </TableCell>
      ))}
    </TableRow>
  )
}

/** A row's placeholder per transaction the panel will show, so the panel keeps its height when they arrive. */
function TransactionsSkeleton({ rows }: { rows: number }) {
  const placeholders = rows === 0 ? <NothingRow /> : times(rows).map((row) => <SkeletonRow key={row} />)

  // Inert, not only hidden: its table's scroll area is otherwise a tab stop with nothing in it.
  return (
    <div inert>
      <TransactionsTable label="Transactions" rows={placeholders} />
    </div>
  )
}

export function Transactions({ entityId, accountId }: AccountProps) {
  const { account } = useAccount({ entityId, accountId })
  const { reset } = useQueryErrorResetBoundary()
  const unsaved = useUnsavedTransfers(accountId)
  // The Transactions page has the entity's whole ledger, opened on this account's lines.
  const inLedger = linkOptions({
    to: '/entities/$entityId/transactions',
    params: { entityId },
    search: { account: accountId },
  })
  const titleRef = useRef<HTMLHeadingElement>(null)

  return (
    <Panel
      className="overflow-hidden"
      labelledBy="transactions-title"
      header={
        <div className="card-header">
          <h2 ref={titleRef} tabIndex={-1} id="transactions-title" className="text-card-title font-semibold">
            Transactions in {account.name}
          </h2>
          <div className="flex items-center gap-2">
            {account.transactions > LATEST_LINES && (
              <ButtonLink {...inLedger} variant="tertiary">
                View all
              </ButtonLink>
            )}
            <ButtonLink {...inLedger} aria-label="Filters, on the Transactions page" variant="secondary" size="sm">
              <ListFilter aria-hidden="true" className="size-3.5" />
              Filters
            </ButtonLink>
            <ExportLedger
              entityId={entityId}
              accounts={[account]}
              asked={{ accountId }}
              empty={!account.transactions}
              size="sm"
            />
          </div>
        </div>
      }
      skeleton={<TransactionsSkeleton rows={Math.min(account.transactions, LATEST_LINES) + unsaved.length} />}
      what="the transactions"
      onRetry={reset}
    >
      <TransactionRows
        entityId={entityId}
        account={account}
        unsaved={unsaved}
        onAnswered={() => titleRef.current?.focus()}
      />
    </Panel>
  )
}
