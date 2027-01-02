import { CircleX } from 'lucide-react'
import type { ReactNode } from 'react'
import { COUNTRY, PAYMENT_EVENT, type AccountListing, type Conversion, type SinglePaymentDetails } from '@/contract'
import { wasSent } from '@/domain/banking/payment-progress'
import { Money } from '@/web/components/money'
import { FAILURE_LABEL, PURPOSE_CODE_LABEL, RAIL_ARRIVAL, RAIL_LABEL } from '@/web/lib/banking-labels'
import { countryName, formatDateTime, formatDayOrToday, isIban, maskedIban } from '@/web/lib/format'
import { formatAmount, formatRate } from '@/web/lib/money'
import { CopyDetail, Detail, Section } from '../sheet-details'
import { nameFor } from './person-name'

interface FromAccountProps {
  payment: SinglePaymentDetails
  /** The one it is paid from. */
  account: AccountListing
}

/** Money that left came back; money that never left is where it was. */
function whatHappened({ payment, account }: FromAccountProps, failedAt: string) {
  const { payeeBank, conversion, amount, fromCurrency } = payment
  const when = formatDateTime(failedAt)

  if (!wasSent(payment)) {
    return `The payment failed on ${when}. No money left ${account.name}.`
  }

  const returned = `${formatAmount(conversion?.sold ?? amount, fromCurrency)} ${fromCurrency}`

  return `${payeeBank} returned this payment on ${when}. ${returned} is back in ${account.name}.`
}

/** Why it failed, where its money is, and what to do next. */
export function PaymentFailure({ payment, account }: FromAccountProps) {
  const failure = payment.history.find(({ type }) => type === PAYMENT_EVENT.failed)
  if (!failure) return null

  return (
    <div className="danger-banner flex items-start gap-2.5">
      <CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
      <div className="flex flex-col gap-0.5">
        <p className="font-semibold">{failure.failure ? FAILURE_LABEL[failure.failure] : 'Payment failed'}</p>
        <p>
          {whatHappened({ payment, account }, failure.at)}{' '}
          {`Check the account details with ${payment.payee}, then repeat the payment.`}
        </p>
      </div>
    </div>
  )
}

/** What the payee's bank calls the account it holds. */
function accountLabel({ payeeAccount, country }: SinglePaymentDetails) {
  if (isIban(payeeAccount)) return 'IBAN'

  return country === COUNTRY.GB ? 'Sort code and account' : 'Account number'
}

interface PaymentFactsProps extends FromAccountProps {
  userId: string
}

/** Where it goes, how and why. */
export function PaymentFacts({ payment, account, userId }: PaymentFactsProps) {
  const { payeeBank, city, country, payeeAccount, payeeBic, rail, reference, purposeCode, valueDate, createdBy } =
    payment

  return (
    <Section title="Details">
      <Detail label="From account">{`${account.name} · ${maskedIban(account.iban)}`}</Detail>
      <Detail label="Payee bank">{`${payeeBank} · ${city}, ${countryName(country)}`}</Detail>
      <CopyDetail label={accountLabel(payment)} value={payeeAccount} />
      <CopyDetail label="SWIFT/BIC" value={payeeBic} />
      <Detail label="Rail">{`${RAIL_LABEL[rail]} · ${RAIL_ARRIVAL[rail]}`}</Detail>
      <Detail label="Reference">{reference}</Detail>
      <Detail label="Purpose code">
        {purposeCode ? `${purposeCode} · ${PURPOSE_CODE_LABEL[purposeCode]}` : 'Not needed for this destination'}
      </Detail>
      <Detail label="Value date">{formatDayOrToday(valueDate)}</Detail>
      <Detail label="Created by">{nameFor(createdBy, userId)}</Detail>
    </Section>
  )
}

function Cost({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-end tabular-nums">{children}</dd>
    </div>
  )
}

interface PaymentConversionProps {
  payment: SinglePaymentDetails
  conversion: Conversion
}

/** What a payment cost in the currency it was paid from, with the rate both ways round. */
export function PaymentConversion({ payment, conversion }: PaymentConversionProps) {
  const { fromCurrency, currency } = payment
  const { sold, rate, fee } = conversion

  return (
    <section aria-labelledby="payment-conversion" className="inset-box flex flex-col gap-1.5 px-3.5 py-3">
      <h3 id="payment-conversion" className="text-card-title font-semibold">
        Currency conversion
      </h3>
      <dl className="flex flex-col gap-1.5">
        <Cost label="You sent">
          <Money amount={sold} currency={fromCurrency} />
        </Cost>
        <Cost label="Rate">
          {`1 ${fromCurrency} = ${formatRate(rate, currency)} ${currency} · `}
          {`1 ${currency} = ${formatRate(1 / rate, fromCurrency)} ${fromCurrency}`}
        </Cost>
        <Cost label="Fee">
          <Money amount={fee} currency={fromCurrency} flag={false} />
        </Cost>
      </dl>
    </section>
  )
}
