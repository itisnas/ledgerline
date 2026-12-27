import type { AccountListing, BulkPayment, Payment, SamplePayment, SinglePayment } from '@/contract'

/** A payment as the table draws it: a preview's sample has no time and no bank details. */
export type SingleRow = SamplePayment & Partial<Pick<SinglePayment, 'payeeAccount' | 'scheduledFor' | 'createdAt'>>

export type BatchRow = BulkPayment & { account: string }

export type PaymentRow = SingleRow | BatchRow

/** The payments, each with the name of the account it is paid from. */
export function rowsOf(payments: Payment[], accounts: AccountListing[]): PaymentRow[] {
  const names = new Map(accounts.map(({ id, name }) => [id, name]))

  return payments.map((payment) => ({ ...payment, account: names.get(payment.accountId) ?? '' }))
}
