import {
  PAYMENT_KIND,
  type AccountListing,
  type BulkPayment,
  type PaidTo,
  type Payment,
  type PaymentStatus,
  type SamplePayment,
  type SinglePayment,
} from '@/contract'
import { accountNames } from '../account-names'

/** A payment as the table draws it: a preview's sample has no time and no bank details. */
export interface SingleRow extends SamplePayment {
  payeeAccount?: SinglePayment['payeeAccount']
  scheduledFor?: SinglePayment['scheduledFor']
  createdAt?: SinglePayment['createdAt']
}

export interface BatchRow extends BulkPayment {
  account: string
}

/** A payment inside a batch: numbered in it, paid from its account, and as far along as it is. */
interface InBatchRow extends PaidTo {
  kind: 'in_batch'
  id: string
  account: string
  status: PaymentStatus
  /** The batch has one; its payments don't. */
  createdAt?: undefined
}

export type PaymentRow = SingleRow | BatchRow | InBatchRow

/** A batch's payments, numbered "#01", "#02"… in the order they were uploaded. Nothing else holds any. */
export function rowsInBatch(row: PaymentRow): InBatchRow[] {
  if (row.kind !== PAYMENT_KIND.bulk) return []

  const { payments, account, status } = row

  return payments.map((payment, index) => ({
    ...payment,
    kind: 'in_batch',
    id: `#${String(index + 1).padStart(2, '0')}`,
    account,
    status,
  }))
}

/** The payments, each with the name of the account it is paid from. */
export function rowsOf(payments: Payment[], accounts: AccountListing[]): PaymentRow[] {
  const nameOf = accountNames(accounts)

  return payments.map((payment) => ({ ...payment, account: nameOf(payment.accountId) }))
}
