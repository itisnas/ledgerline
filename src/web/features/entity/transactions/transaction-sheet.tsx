import type { ReactNode } from 'react'
import type { AccountListing, InboundDetails, Transaction } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag } from '@/web/components/money'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { formatDateTime } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { cn } from '@/web/lib/utils'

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
  transaction: Transaction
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

interface PaymentInDetailsProps extends LineProps {
  inbound: InboundDetails
}

function PaymentInDetails({ transaction, account, inbound }: PaymentInDetailsProps) {
  return (
    <>
      <Section title="From">
        <Detail label="Payer name">{inbound.payer}</Detail>
        <CopyDetail label="Payer IBAN" value={inbound.payerIban} />
        <Detail label="Payer bank">{inbound.payerBank}</Detail>
      </Section>
      <Section title="To">
        <Detail label="Receiving account">{account.name}</Detail>
        <CopyDetail label="Receiving IBAN" value={account.iban} />
        <Detail label="Rail">{inbound.rail}</Detail>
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

interface TransactionSheetProps {
  /** The line the address names; none when it names none, or one that isn't in the ledger. */
  transaction: Transaction | undefined
  accounts: AccountListing[]
  onClose: () => void
}

/** One line of the ledger, with who paid when it came from outside (canvas TransactionsSheet). */
export function TransactionSheet({ transaction, accounts, onClose }: TransactionSheetProps) {
  const account = accounts.find(({ id }) => id === transaction?.accountId)

  return (
    <Sheet open={Boolean(transaction && account)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-110">
        {transaction && account && (
          <>
            <div className="border-b border-line py-4 ps-5 pe-14">
              <SheetTitle>{transaction.inbound ? 'Inbound payment' : transaction.type}</SheetTitle>
            </div>
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
              <Summary transaction={transaction} account={account} />
              {transaction.inbound ? (
                <PaymentInDetails transaction={transaction} account={account} inbound={transaction.inbound} />
              ) : (
                <LineDetails transaction={transaction} account={account} />
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
