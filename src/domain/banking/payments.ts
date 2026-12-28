import type { BulkPayment, Currency, Payment, PaymentCounts, PaymentStatus } from '@/contract'
import { includesText } from '@/domain/includes-text'
import { ukDay } from '@/domain/uk-day'
import { unitsOf } from './balances'

/** The Payments page's tabs, one for each count. */
export type PaymentTab = keyof PaymentCounts

/** The status each tab shows; All shows every one. */
const TAB_STATUS: Record<Exclude<PaymentTab, 'all'>, PaymentStatus> = {
  awaitingApproval: 'Awaiting approval',
  scheduled: 'Scheduled',
  drafts: 'Draft',
  failed: 'Failed',
}

/** Whether the tab shows this payment. */
export const inTab = (tab: PaymentTab, payment: Payment) => tab === 'all' || payment.status === TAB_STATUS[tab]

/** How many payments each tab of the Payments page shows (spec: Payments): a bulk batch is one, whatever it holds. */
export function paymentCounts(payments: Payment[]): PaymentCounts {
  const countOf = (tab: PaymentTab) => payments.filter((payment) => inTab(tab, payment)).length

  return {
    all: countOf('all'),
    awaitingApproval: countOf('awaitingApproval'),
    scheduled: countOf('scheduled'),
    drafts: countOf('drafts'),
    failed: countOf('failed'),
  }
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
  ...(payment.kind === 'Bulk' ? otherTotals(payment) : []),
]

/** What the payments are narrowed to; whatever is left out keeps every one. */
export type PaymentFilter = {
  q?: string
  status?: PaymentStatus
  currency?: Currency
  /** An account's id. */
  account?: string
  /** The first and last UK days it was created on, both included, e.g. "2026-12-01". */
  from?: string
  to?: string
  /** The least and most it comes to, both included, in whole units of its own currency. */
  min?: number
  max?: number
}

/** What a search looks through, a line each: a batch is also found by whoever it pays. */
function searchedText(payment: Payment) {
  const inBatch = payment.kind === 'Bulk' ? payment.payments : []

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
  const { q = '', status, account, from, to } = filter
  const day = ukDay(new Date(payment.createdAt))

  return (
    includesText(searchedText(payment), q.trim()) &&
    (!status || payment.status === status) &&
    (!account || payment.accountId === account) &&
    (!from || day >= from) &&
    (!to || day <= to) &&
    paysWithin(payment, filter)
  )
}

/** The payments that pass the search and every filter, in the order given. */
export const matchingPayments = (payments: Payment[], filter: PaymentFilter) =>
  payments.filter((payment) => matches(payment, filter))
