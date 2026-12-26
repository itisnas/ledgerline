import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link, notFound } from '@tanstack/react-router'
import { ArrowLeftRight, ArrowUpDown, ArrowUpRight, ChevronLeft, Download, ListFilter, Share } from 'lucide-react'
import { toast } from '@/web/lib/toast'
import { useRef, type ReactNode } from 'react'
import type { Account, Balance, Transaction } from '@/contract'
import { accountNumberOf, BANK_ADDRESS, BANK_NAME, BIC, sortCodeOf } from '@/domain/banking/account-details'
import { BOOK_TRADES, EXPORT, MAKE_PAYMENTS } from '@/domain/banking/access'
import { balanceEstimate, leftAfterPending } from '@/domain/banking/balances'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import type { WriteStatus } from '@/web/api/optimistic-collection'
import { Can, Refused } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { ButtonLink } from '@/web/components/button-link'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag, Money } from '@/web/components/money'
import { Panel, Skeleton } from '@/web/components/panel'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { SegmentTabsList, SegmentTabsTrigger, Tabs, TabsContent } from '@/web/components/tabs'
import { currencyCount, formatLogTime, formatTime } from '@/web/lib/format'
import { CURRENCY_NAMES, formatAmount } from '@/web/lib/money'
import { useToggle } from '@/web/lib/use-toggle'
import { cn, times } from '@/web/lib/utils'
import { accountOf, transactionsQuery } from './api'
import type { DetailsTab } from './details-tab'
import { ledgerOf } from '@/domain/banking/ledger'
import { TransferDialog } from './transfer-dialog'
import { useTransfers, useUnsavedTransfers, type UnsavedTransfer } from './transfers'

type AccountProps = { entityId: string; accountId: string }

/** The route's loader has the accounts, so the account is there in the first frame. */
function useAccount({ entityId, accountId }: AccountProps) {
  const { data: accounts, dataUpdatedAt } = useSuspenseQuery(entityAccountsQuery(entityId))

  return { account: accountOf(accounts, accountId), updatedAt: dataUpdatedAt }
}

/** The open entity's status, for the account's badge: an inactive entity's accounts are inactive too. */
function useEntityStatus(entityId: string) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw notFound()

  return entity.status
}

// Below 1280px the actions stack under the balance; phones give Send payment its own row and every button a 44px target.
function HeaderActions({ entityId, accountId }: AccountProps) {
  const [transferring, transferDialog] = useToggle()

  return (
    <div className="flex flex-none flex-wrap gap-2 max-sm:w-full">
      <Can do={MAKE_PAYMENTS}>
        <ButtonLink
          variant="primary"
          to="/entities/$entityId/payments/new"
          params={{ entityId }}
          className="max-sm:h-11 max-sm:w-full"
        >
          <ArrowUpRight aria-hidden="true" className="size-4" />
          Send payment
        </ButtonLink>
      </Can>
      <Can do={MAKE_PAYMENTS}>
        <Button variant="secondary" onClick={transferDialog.on} className="max-sm:h-11 max-sm:flex-1">
          <ArrowUpDown aria-hidden="true" className="size-4" />
          Transfer
        </Button>
        <TransferDialog
          entityId={entityId}
          accountId={accountId}
          open={transferring}
          onOpenChange={transferDialog.set}
        />
      </Can>
      <Can do={BOOK_TRADES}>
        <ButtonLink
          variant="secondary"
          to="/entities/$entityId/trades/new"
          params={{ entityId }}
          className="max-sm:h-11 max-sm:flex-1"
        >
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          Convert
        </ButtonLink>
      </Can>
      <Can do={EXPORT}>
        <Refused reason="Statements are coming soon.">
          <Button variant="secondary" size="icon" aria-label="Download statement" className="max-sm:size-11">
            <Download aria-hidden="true" className="size-4" />
          </Button>
        </Refused>
      </Can>
    </div>
  )
}

/** The account card at full width: its name, what it's worth in pounds, and what you can do with it. */
function AccountHeader({ entityId, accountId }: AccountProps) {
  const { account, updatedAt } = useAccount({ entityId, accountId })
  const status = useEntityStatus(entityId)
  const estimate = balanceEstimate(account.balances, 'GBP')

  return (
    <section
      aria-labelledby="account-title"
      className="card flex flex-col items-start gap-4 px-6 py-5 xl:flex-row xl:items-center xl:gap-8"
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <h1 id="account-title" className="text-section font-semibold">
            {account.name}
          </h1>
          <span className="count-chip">{currencyCount(account.balances.length)}</span>
          <StatusBadge status={status} />
        </div>
        <span className="text-caption font-medium text-ink-muted">Balance estimate</span>
        <span className="font-serif text-display font-semibold whitespace-nowrap">
          {formatAmount(estimate, 'GBP')} <span className="font-sans text-base font-medium text-ink-muted">GBP</span>
        </span>
        <span className="text-caption text-ink-muted">
          Estimated at today’s mid rates. Nothing converts automatically. Last updated {formatTime(updatedAt)}.
        </span>
      </div>
      <HeaderActions entityId={entityId} accountId={accountId} />
    </section>
  )
}

function BalanceRow({ entityId, balance }: { entityId: string; balance: Balance }) {
  const pending = balance.pending ?? 0

  return (
    <TableRow>
      <TableHead scope="row" className="h-11 text-ink">
        <span className="flex items-center gap-2.5">
          <CurrencyFlag currency={balance.currency} className="size-5" />
          <span className="flex flex-col leading-4 text-table font-medium">
            {balance.currency}
            <span className="text-caption font-normal text-ink-muted">{CURRENCY_NAMES[balance.currency]}</span>
          </span>
        </span>
      </TableHead>
      <TableCell className="text-end tabular-nums">{formatAmount(balance.amount, balance.currency)}</TableCell>
      <TableCell className="text-end text-ink-muted tabular-nums">{formatAmount(-pending, balance.currency)}</TableCell>
      <TableCell className="text-end font-medium tabular-nums">
        {formatAmount(leftAfterPending(balance), balance.currency)}
      </TableCell>
      <TableCell className="text-end">
        <Can do={BOOK_TRADES}>
          <ButtonLink
            variant="tertiary"
            size="sm"
            aria-label={`Convert ${balance.currency}`}
            to="/entities/$entityId/trades/new"
            params={{ entityId }}
          >
            Convert
          </ButtonLink>
        </Can>
      </TableCell>
    </TableRow>
  )
}

const BALANCES = 'Balances'

function Balances({ entityId, accountId }: AccountProps) {
  const { account } = useAccount({ entityId, accountId })

  return (
    <section aria-labelledby="balances-title" className="card overflow-hidden">
      <div className="card-header">
        <h2 id="balances-title" className="text-card-title font-semibold">
          {BALANCES}
        </h2>
        <span className="text-caption text-ink-muted">Pending = payments approved but not yet sent</span>
      </div>
      <Table label={BALANCES} className="min-w-168 table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Currency</TableHead>
            <TableHead className="w-36 text-end">Available</TableHead>
            <TableHead className="w-29 text-end">Pending</TableHead>
            <TableHead className="w-36 text-end">Total</TableHead>
            <TableHead className="w-25">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {account.balances.map((balance) => (
            <BalanceRow key={balance.currency} entityId={entityId} balance={balance} />
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

type DetailLine = { term: string; value: string; copies: boolean }

/** Each detail of the account, by name, so each tab and the shared text pick theirs. */
function detailLinesOf(account: Account) {
  return {
    beneficiary: { term: 'Beneficiary', value: account.beneficiary, copies: true },
    accountNumber: { term: 'Account number', value: accountNumberOf(account.iban), copies: true },
    sortCode: { term: 'Sort code', value: sortCodeOf(account.iban), copies: true },
    iban: { term: 'IBAN', value: account.iban, copies: true },
    bic: { term: 'SWIFT/BIC', value: BIC, copies: true },
    // As the board draws them: the bank's own name and address aren't copied one by one.
    bank: { term: 'Bank', value: BANK_NAME, copies: false },
    bankAddress: { term: 'Bank address', value: BANK_ADDRESS, copies: false },
  }
}

const localDetails = (account: Account): DetailLine[] => {
  const line = detailLinesOf(account)

  return [line.beneficiary, line.accountNumber, line.sortCode, line.bank, line.bankAddress]
}

const internationalDetails = (account: Account): DetailLine[] => {
  const line = detailLinesOf(account)

  return [line.beneficiary, line.iban, line.bic, line.bank, line.bankAddress]
}

/** Every detail a payer could ask for, one per line: what "Share details" copies. */
function sharedText(account: Account) {
  const line = detailLinesOf(account)
  const lines = [line.beneficiary, line.accountNumber, line.sortCode, line.iban, line.bic, line.bank, line.bankAddress]

  return lines.map(({ term, value }) => `${term}: ${value}`).join('\n')
}

function DetailList({ lines }: { lines: DetailLine[] }) {
  return (
    <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-2.5 text-table">
      {lines.map(({ term, value, copies }) => (
        <div key={term} className="contents">
          <dt className="text-ink-muted">{term}</dt>
          <dd>{copies ? <CopyField label={term} value={value} /> : value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The currencies other than pounds, as a sentence: "EUR, USD, CHF and SEK". */
function othersOf(account: Account) {
  const others = account.balances.map((balance) => balance.currency).filter((currency) => currency !== 'GBP')

  return new Intl.ListFormat('en-GB').format(others)
}

type AccountDetailProps = AccountProps & {
  /** The details' tab, as the address holds it. */
  detailsTab: DetailsTab
  onDetailsTab: (detailsTab: DetailsTab) => void
}

function AccountDetails({ entityId, accountId, detailsTab, onDetailsTab }: AccountDetailProps) {
  const { account } = useAccount({ entityId, accountId })

  const share = () =>
    navigator.clipboard.writeText(sharedText(account)).then(
      () => toast.success('Account details copied'),
      () => toast.error('We couldn’t copy the details. Copy them one at a time.'),
    )

  return (
    <section aria-labelledby="details-title" className="card">
      <div className="card-header">
        <h2 id="details-title" className="text-card-title font-semibold">
          Account details
        </h2>
        <Button variant="secondary" size="sm" onClick={share}>
          <Share aria-hidden="true" className="size-3.5" />
          Share details
        </Button>
      </div>
      <Tabs value={detailsTab} onValueChange={onDetailsTab} className="flex flex-col gap-3.5 px-4 pt-3 pb-4">
        <SegmentTabsList aria-label="Account details" className="self-start">
          <SegmentTabsTrigger value="local">Local (UK)</SegmentTabsTrigger>
          <SegmentTabsTrigger value="international">International</SegmentTabsTrigger>
        </SegmentTabsList>
        <TabsContent value="local" className="flex flex-col gap-3.5">
          <DetailList lines={localDetails(account)} />
        </TabsContent>
        <TabsContent value="international" className="flex flex-col gap-3.5">
          <DetailList lines={internationalDetails(account)} />
          <span className="text-caption text-ink-muted">
            Use these details to receive {othersOf(account) || 'other currencies'} by SWIFT or SEPA. For GBP from UK
            banks, use the Local tab.
          </span>
        </TabsContent>
      </Tabs>
    </section>
  )
}

// Every column and a 200px description need 792px; a narrower card lets Reference go (canvas Transactions, `hide-md`).
const REFERENCE_HIDDEN = '@max-[792px]:hidden'

function TransactionRow({ transaction }: { transaction: Transaction }) {
  return (
    <TableRow>
      <TableCell className="text-ink-muted tabular-nums">{formatLogTime(transaction.at)}</TableCell>
      <TableCell className="font-medium">{transaction.description}</TableCell>
      <TableCell className="text-ink-muted">{transaction.type}</TableCell>
      <TableCell className={cn('truncate text-ink-muted', REFERENCE_HIDDEN)}>{transaction.reference}</TableCell>
      <TableCell className="text-end">
        {/* A block, not inline on the text's baseline, so the flag sits in the row's middle, where its skeleton bar is. */}
        <Money amount={transaction.amount} currency={transaction.currency} signed className="flex justify-end" />
      </TableCell>
    </TableRow>
  )
}

type UnsavedRowProps = {
  transfer: UnsavedTransfer & { status: WriteStatus }
  /** Called once Retry or Dismiss has taken its button away, so focus has somewhere to go. */
  onAnswered: () => void
}

/** Where an unsaved transfer has got to: "Saving…", or "Not saved" with what to do about it. */
function UnsavedState({ transfer, onAnswered }: UnsavedRowProps) {
  const transfers = useTransfers()
  const { id, line, status } = transfer
  if (status === 'saving') return <span className="text-ink-muted">Saving…</span>

  const retry = () => {
    void transfers.retry(id)
    onAnswered()
  }
  const dismiss = () => {
    transfers.dismiss(id)
    onAnswered()
  }

  return (
    <span className="flex items-center gap-2">
      <span className="font-medium text-danger">Not saved</span>
      {status === 'failed' && (
        <Button variant="tertiary" size="sm" aria-label={`Retry: ${line.description}`} onClick={retry}>
          Retry
        </Button>
      )}
      <Button variant="tertiary" size="sm" aria-label={`Dismiss: ${line.description}`} onClick={dismiss}>
        Dismiss
      </Button>
    </span>
  )
}

/** A transfer among the ledger's lines, at a line's own height. Its state takes the Type column, which it doesn't need. */
function UnsavedRow({ transfer, onAnswered }: UnsavedRowProps) {
  const { line, status } = transfer

  return (
    <TableRow>
      <TableCell className="text-ink-muted tabular-nums">
        {status === 'saving' ? 'Just now' : formatLogTime(line.at)}
      </TableCell>
      <TableCell colSpan={2}>
        <span className="flex items-center justify-between gap-3">
          <span className="truncate font-medium">{line.description}</span>
          <UnsavedState transfer={transfer} onAnswered={onAnswered} />
        </span>
      </TableCell>
      <TableCell className={cn('truncate text-ink-muted', REFERENCE_HIDDEN)}>{line.reference}</TableCell>
      <TableCell className="text-end">
        <Money amount={line.amount} currency={line.currency} signed className="flex justify-end" />
      </TableCell>
    </TableRow>
  )
}

// Description takes what the others leave and may wrap; the rest fit what they hold, a free-text reference truncating.
const COLUMNS = [
  { header: 'Date', className: 'w-36' },
  { header: 'Description', className: '' },
  { header: 'Type', className: 'w-32' },
  { header: 'Reference', className: 'w-36', hide: REFERENCE_HIDDEN },
  { header: 'Amount', className: 'w-44 text-end' },
]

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

function TransactionsTable({ label, rows }: { label: string; rows: ReactNode }) {
  return (
    // The container Reference's query reads. Without it, the columns and a 200px description need 648px; a narrower
    // card scrolls the table sideways.
    <div className="@container">
      <Table label={label} className="min-w-162 table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((column) => (
              <TableHead key={column.header} className={cn(column.className, column.hide)}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  )
}

type TransactionRowsProps = {
  entityId: string
  account: Account
  unsaved: UnsavedRowProps['transfer'][]
  onAnswered: () => void
}

/** The account's ledger, the latest first, with any transfer not saved yet in its place among the lines. */
function TransactionRows({ entityId, account, unsaved, onAnswered }: TransactionRowsProps) {
  const { data: transactions } = useSuspenseQuery(transactionsQuery(entityId))

  const rows = [
    ...unsaved.map((transfer) => ({
      at: transfer.line.at,
      row: <UnsavedRow key={transfer.id} transfer={transfer} onAnswered={onAnswered} />,
    })),
    ...ledgerOf(transactions, account.id).map((transaction) => ({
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

/** A row's placeholder per transaction the account counts, so the panel keeps its height when they arrive. */
function TransactionsSkeleton({ rows }: { rows: number }) {
  const placeholders = rows === 0 ? <NothingRow /> : times(rows).map((row) => <SkeletonRow key={row} />)

  // Inert, not only hidden: its table's scroll area is otherwise a tab stop with nothing in it.
  return (
    <div inert>
      <TransactionsTable label="Transactions" rows={placeholders} />
    </div>
  )
}

function Transactions({ entityId, accountId }: AccountProps) {
  const { account } = useAccount({ entityId, accountId })
  const { reset } = useQueryErrorResetBoundary()
  const unsaved = useUnsavedTransfers(accountId)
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
          <div className="flex gap-2">
            <Refused reason="Filters are coming soon.">
              <Button variant="secondary" size="sm">
                <ListFilter aria-hidden="true" className="size-3.5" />
                Filters
              </Button>
            </Refused>
            <Can do={EXPORT}>
              <Refused reason="Exports are coming soon.">
                <Button variant="secondary" size="sm">
                  <Download aria-hidden="true" className="size-3.5" />
                  Export CSV
                </Button>
              </Refused>
            </Can>
          </div>
        </div>
      }
      skeleton={<TransactionsSkeleton rows={account.transactions + unsaved.length} />}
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

/**
 * One account: its balance estimate and actions, each currency's balance, the details payers need, and its ledger
 * (canvas AccountDetail).
 */
export function AccountDetail({ entityId, accountId, detailsTab, onDetailsTab }: AccountDetailProps) {
  return (
    <>
      <Link
        to="/entities/$entityId/accounts"
        params={{ entityId }}
        className="flex items-center gap-1.5 self-start text-table font-medium"
      >
        <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        All accounts
      </Link>
      <AccountHeader entityId={entityId} accountId={accountId} />
      {/* Side by side only where the balances keep their columns, as on the board at 1440px; stacked below that. */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-4 @[68rem]:grid-cols-[minmax(0,1fr)_400px]">
          <Balances entityId={entityId} accountId={accountId} />
          <AccountDetails
            entityId={entityId}
            accountId={accountId}
            detailsTab={detailsTab}
            onDetailsTab={onDetailsTab}
          />
        </div>
      </div>
      <Transactions entityId={entityId} accountId={accountId} />
    </>
  )
}
