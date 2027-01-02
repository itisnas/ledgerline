import type { AccountListing, BulkPayment, PaymentDetails } from '@/contract'
import { payeeCount } from '@/domain/banking/payments'
import { Money } from '@/web/components/money'
import { Skeleton } from '@/web/components/skeleton'
import { formatDayOrToday, maskedIban, plural } from '@/web/lib/format'
import { times } from '@/web/lib/utils'
import { Detail, Section } from '../sheet-details'
import { nameFor } from './person-name'

interface BatchFactsProps {
  batch: BulkPayment & Pick<PaymentDetails, 'valueDate'>
  /** The one it is paid from. */
  account: AccountListing
  userId: string
}

/** What a batch's payments share; where each goes is its own. */
export function BatchFacts({ batch, account, userId }: BatchFactsProps) {
  const { reference, valueDate, createdBy } = batch

  return (
    <Section title="Details">
      <Detail label="From account">{`${account.name} · ${maskedIban(account.iban)}`}</Detail>
      <Detail label="Reference">{reference}</Detail>
      <Detail label="Value date">{formatDayOrToday(valueDate)}</Detail>
      <Detail label="Created by">{nameFor(createdBy, userId)}</Detail>
    </Section>
  )
}

/** Every payment in a batch, in the order they were uploaded (canvas PaymentsSheetBatch). */
export function BatchPayments({ batch }: { batch: BulkPayment }) {
  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="batch-payments" className="text-card-title font-semibold">
          {plural(batch.payments.length, 'payment')}
        </h3>
        <span className="text-caption text-ink-muted">{plural(payeeCount(batch), 'payee')}</span>
      </div>
      <ul aria-labelledby="batch-payments">
        {batch.payments.map(({ payee, reference, amount, currency }, index) => (
          <li key={index} className="batch-payment">
            <span className="flex min-w-0 flex-col leading-4.5">
              <span className="font-medium wrap-break-word">{payee}</span>
              <span className="text-caption wrap-break-word text-ink-muted">{reference}</span>
            </span>
            <Money amount={amount} currency={currency} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** As many rows as the batch has payments, so the sheet is as long as it will be. */
export function BatchPaymentsSkeleton({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-1">
      <Skeleton className="h-5 w-24" />
      <div>
        {times(count).map((index) => (
          <div key={index} className="batch-payment">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}
