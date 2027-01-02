import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { TRANSACTION_TYPE, type AccountListing, type InboundDetails, type TransactionLine } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag } from '@/web/components/money'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { Skeleton } from '@/web/components/skeleton'
import { formatDateTime } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { cn } from '@/web/lib/utils'
import { RAIL_LABEL, TRANSACTION_TYPE_LABEL } from '@/web/lib/banking-labels'
import { transactionQuery } from '../api'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <h3 className="text-card-title font-semibold">{title}</h3>
      <dl className="grid grid-cols-[132px_1fr] gap-x-3 gap-y-2.5">{children}</dl>
    </section>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 wrap-break-word">{children}</dd>
    </>
  )
}

function CopyDetail({ label, value }: { label: string; value: string }) {
  return (
    <Detail label={label}>
      <CopyField label={label} value={value} />
    </Detail>
  )
}

interface LineProps {
  transaction: TransactionLine
  account: AccountListing
}

/** The amount, large, then where it went and when. */
function Summary({ transaction, account }: LineProps) {
  const { amount, currency, at } = transaction

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2.5 text-page font-semibold tabular-nums">
        <CurrencyFlag currency={currency} className="size-6" />
        <span className={cn(amount > 0 && 'text-success')}>{formatAmount(amount, currency, { signed: true })}</span>
        <span className="text-body font-medium text-ink-muted">{currency}</span>
      </p>
      <p className="flex items-center gap-2">
        <StatusBadge status="Completed" />
        <span className="text-ink-muted">
          {`${amount > 0 ? 'into' : 'from'} ${account.name} · ${formatDateTime(at)}`}
        </span>
      </p>
    </div>
  )
}

/** A value's place while it loads, as tall as its line. */
const WAITING = <Skeleton className="my-1 h-3 w-40" />

/** The payer's details, which only the one line's own answer has: here, on their way, or not to be had. */
interface PayerProps {
  inbound: InboundDetails | undefined
  failed: boolean
  onRetry: () => void
}

function Payer({ inbound, failed, onRetry }: PayerProps) {
  if (failed) {
    return (
      <div role="alert" className="col-span-full flex items-center gap-3">
        <span className="text-ink-muted">We couldn’t load who paid.</span>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    )
  }

  return (
    <>
      <Detail label="Payer name">{inbound?.payer ?? WAITING}</Detail>
      <Detail label="Payer IBAN">
        {inbound ? <CopyField label="Payer IBAN" value={inbound.payerIban} /> : WAITING}
      </Detail>
      <Detail label="Payer bank">{inbound?.payerBank ?? WAITING}</Detail>
    </>
  )
}

/** What the row says is here at once, whatever becomes of the payer's details. */
function PaymentInDetails({ transaction, account, ...payer }: LineProps & PayerProps) {
  const { inbound, failed } = payer

  return (
    <>
      <Section title="From">
        <Payer {...payer} />
      </Section>
      <Section title="To">
        <Detail label="Receiving account">{account.name}</Detail>
        <CopyDetail label="Receiving IBAN" value={account.iban} />
        {!failed && <Detail label="Rail">{inbound ? RAIL_LABEL[inbound.rail] : WAITING}</Detail>}
        <Detail label="Reference">{transaction.reference}</Detail>
        <CopyDetail label="Ledgerline ID" value={transaction.id} />
      </Section>
    </>
  )
}

function LineDetails({ transaction, account }: LineProps) {
  return (
    <Section title="Details">
      <Detail label="Description">{transaction.description}</Detail>
      <Detail label="Account">{account.name}</Detail>
      <CopyDetail label="Account IBAN" value={account.iban} />
      <Detail label="Reference">{transaction.reference}</Detail>
      <CopyDetail label="Ledgerline ID" value={transaction.id} />
    </Section>
  )
}

interface OpenLineProps extends LineProps, PayerProps {
  /** The line's own answer is on its way. */
  waiting: boolean
}

/** The sheet's title, then the line: a payment in says who paid, any other says what it was. */
function OpenLine({ waiting, ...line }: OpenLineProps) {
  const { transaction, account } = line
  const isPaymentIn = transaction.type === TRANSACTION_TYPE.payment_in

  return (
    <>
      <div className="border-b border-line py-4 ps-5 pe-14">
        <SheetTitle>{isPaymentIn ? 'Inbound payment' : TRANSACTION_TYPE_LABEL[transaction.type]}</SheetTitle>
      </div>
      <div aria-busy={waiting} className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        <Summary transaction={transaction} account={account} />
        {isPaymentIn ? <PaymentInDetails {...line} /> : <LineDetails transaction={transaction} account={account} />}
      </div>
    </>
  )
}

interface TransactionSheetProps {
  entityId: string
  /** The line the address names, by its id. */
  lineId: string | undefined
  /** That line, when the page of the ledger behind the sheet has it, so the sheet opens at once. */
  listed: TransactionLine | undefined
  accounts: AccountListing[]
  onClose: () => void
}

/** One line of the ledger, with who paid when it came from outside (canvas TransactionsSheet). */
export function TransactionSheet({ entityId, lineId = '', listed, accounts, onClose }: TransactionSheetProps) {
  // A link's line may be on any page. One that isn't in the ledger opens nothing.
  const { data, isError, isFetching, refetch } = useQuery({
    ...transactionQuery(entityId, lineId),
    enabled: Boolean(lineId),
  })
  // Retry goes back to waiting, and a refetch that fails leaves what is already here.
  const failed = isError && !data && !isFetching
  const transaction = data ?? listed
  const account = accounts.find(({ id }) => id === transaction?.accountId)

  return (
    <Sheet open={Boolean(transaction && account)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-110">
        {transaction && account && (
          <OpenLine
            transaction={transaction}
            account={account}
            inbound={data?.inbound}
            failed={failed}
            waiting={!data && !failed}
            onRetry={() => void refetch()}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
