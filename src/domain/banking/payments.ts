import { z } from 'zod'
import {
  PAYMENT_KIND,
  PAYMENT_STATUS,
  BankDetails,
  BulkPayment,
  PaymentHistory,
  PaymentSortField,
  SinglePayment,
  Payment,
  type Currency,
  type PaymentCounts,
  type PaymentSort,
  type PaymentsQuery,
  type PaymentStatus,
} from '@/contract'
import { includesText } from '@/domain/includes-text'
import { compareNaturally } from '@/domain/natural-order'
import { ukDay } from '@/domain/uk-day'
import { unitsOf } from './balances'

/** A payment as stored: with what has happened to it and, for a single one, its bank details. A list has neither. */
export const TrackedPayment = z.discriminatedUnion('kind', [
  SinglePayment.extend({ ...BankDetails.shape, history: PaymentHistory }),
  BulkPayment.extend({ history: PaymentHistory }),
])
export type TrackedPayment = z.infer<typeof TrackedPayment>

/** A payment as a list shows it: parsing keeps only what the list's own shape has. */
export const asListed = (payment: TrackedPayment) => Payment.parse(payment)

/** The Payments page's tabs, one for each count. */
export type PaymentTab = keyof PaymentCounts

/** The status each tab shows; All shows every one. */
export const TAB_STATUS: Record<PaymentTab, PaymentStatus | undefined> = {
  all: undefined,
  awaitingApproval: PAYMENT_STATUS.awaiting_approval,
  scheduled: PAYMENT_STATUS.scheduled,
  drafts: PAYMENT_STATUS.draft,
  failed: PAYMENT_STATUS.failed,
}

/** What a batch comes to in each currency but its main one, which is its own `amount`; in the order they come. */
export function otherTotals({ currency: main, payments }: BulkPayment) {
  const totals = new Map<Currency, number>()

  for (const { currency, amount } of payments) {
    if (currency !== main) totals.set(currency, (totals.get(currency) ?? 0) + amount)
  }

  return [...totals].map(([currency, amount]) => ({ currency, amount }))
}

/** How many a batch pays, someone it pays twice counted once. */
export const payeeCount = ({ payments }: BulkPayment) => new Set(payments.map(({ payee }) => payee)).size

/** What a payment comes to in each currency it pays in: only a batch has more than one. */
export const totalsOf = (payment: Payment) => [
  { amount: payment.amount, currency: payment.currency },
  ...(payment.kind === PAYMENT_KIND.bulk ? otherTotals(payment) : []),
]

/** What the payments are narrowed to; whatever is left out keeps every one. */
export type PaymentFilter = Omit<PaymentsQuery, 'page' | 'pageSize' | 'sort'>

/** What a search looks through, a line each: a batch is also found by whoever it pays. */
function searchedText(payment: Payment) {
  const inBatch = payment.kind === PAYMENT_KIND.bulk ? payment.payments : []

  return [payment.id, ...[payment, ...inBatch].flatMap(({ payee, reference }) => [payee, reference])].join('\n')
}

/** Whether it pays an amount in the range, in the currency when one is chosen. */
function paysWithin(payment: Payment, { currency: wanted, min = 0, max = Infinity }: PaymentFilter) {
  return totalsOf(payment).some((total) => {
    const units = unitsOf(total)

    return (!wanted || total.currency === wanted) && units >= min && units <= max
  })
}

function matches(payment: Payment, filter: PaymentFilter) {
  const { q = '', status, accountId, from, to } = filter
  const day = ukDay(new Date(payment.createdAt))

  return (
    includesText(searchedText(payment), q.trim()) &&
    (!status || payment.status === status) &&
    (!accountId || payment.accountId === accountId) &&
    (!from || day >= from) &&
    (!to || day <= to) &&
    paysWithin(payment, filter)
  )
}

/** The payments that pass the search and every filter, in the order given. */
export const matchingPayments = (payments: Payment[], filter: PaymentFilter) =>
  payments.filter((payment) => matches(payment, filter))

/** How many payments each tab of the Payments page shows (spec: Payments): a bulk batch is one, whatever it holds. */
export function paymentCounts(payments: Payment[]): PaymentCounts {
  const countOf = (tab: PaymentTab) => matchingPayments(payments, { status: TAB_STATUS[tab] }).length

  return {
    all: countOf('all'),
    awaitingApproval: countOf('awaitingApproval'),
    scheduled: countOf('scheduled'),
    drafts: countOf('drafts'),
    failed: countOf('failed'),
  }
}

/** Every currency the payments pay in, once each, which their entity may not hold. */
export const currenciesPaidIn = (payments: Payment[]) => [
  ...new Set(payments.flatMap(totalsOf).map(({ currency }) => currency)),
]

const SORT_VALUE: Record<PaymentSortField, (payment: Payment) => string | number> = {
  updatedAt: ({ updatedAt }) => updatedAt,
  createdAt: ({ createdAt }) => createdAt,
  amount: unitsOf,
  status: ({ status }) => status,
  id: ({ id }) => id,
}

/** The payments in the order asked for; two alike go by id, either way, so a page never repeats or misses one. */
export function sortedPayments(payments: Payment[], sort: PaymentSort) {
  const valueOf = SORT_VALUE[PaymentSortField.parse(sort.replace('-', ''))]
  const direction = sort.startsWith('-') ? -1 : 1

  return payments.toSorted(
    (a, b) => direction * compareNaturally(valueOf(a), valueOf(b)) || compareNaturally(a.id, b.id),
  )
}
