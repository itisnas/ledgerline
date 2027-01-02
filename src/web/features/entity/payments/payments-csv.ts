import { PAYMENT_KIND, type AccountListing, type PaidTo, type Payment } from '@/contract'
import { csvOf } from '@/web/lib/csv'
import { plainAmount } from '@/web/lib/money'
import { STATUS_LABEL } from '@/web/lib/status'
import { accountNames } from '../account-names'
import { rowsInBatch } from './payment-rows'

const HEADER = [
  'ID',
  'Batch ID',
  'Batch reference',
  'Payee',
  'IBAN or account',
  'Amount',
  'Currency',
  'City',
  'Country',
  'From account',
  'From currency',
  'Reference',
  'Status',
  'Scheduled for',
  'Created by',
  'Created',
]

/** One payment to one payee, whether made alone or in a batch. */
interface PaymentLine extends PaidTo {
  id: string
  batchId: string
  batchReference: string
  account: string
  status: Payment['status']
  scheduledFor?: string
  createdBy: Payment['createdBy']
  createdAt: string
}

/** A single payment's one line, or a line for each of a batch's, so that no amount mixes currencies. */
function linesOf(payment: Payment, account: string): PaymentLine[] {
  if (payment.kind === PAYMENT_KIND.single) return [{ ...payment, account, batchId: '', batchReference: '' }]

  const { id: batchId, reference: batchReference, createdBy, createdAt } = payment

  return rowsInBatch({ ...payment, account }).map((paid) => ({
    ...paid,
    batchId,
    batchReference,
    createdBy,
    createdAt,
  }))
}

/** A line's cells, its time in full so it sorts and converts cleanly. */
const cellsOf = (line: PaymentLine) => [
  line.id,
  line.batchId,
  line.batchReference,
  line.payee,
  line.payeeAccount,
  plainAmount(line.amount, line.currency),
  line.currency,
  line.city,
  line.country,
  line.account,
  line.fromCurrency,
  line.reference,
  STATUS_LABEL[line.status],
  line.scheduledFor ?? '',
  line.createdBy.name,
  line.createdAt,
]

/** The payments as CSV, a batch's one by one. */
export function paymentsCsv(payments: Payment[], accounts: Pick<AccountListing, 'id' | 'name'>[]) {
  const nameOf = accountNames(accounts)
  const lines = payments.flatMap((payment) => linesOf(payment, nameOf(payment.accountId)))

  return csvOf([HEADER, ...lines.map(cellsOf)])
}
