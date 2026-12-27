import type { BulkPayment, Currency, Payment, PaymentCounts, PaymentStatus } from '@/contract'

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
