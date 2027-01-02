import { z } from 'zod'
import {
  PAYMENT_EVENT,
  PAYMENT_KIND,
  PAYMENT_STATUS,
  Payee,
  type OpenPayment,
  type PayeesQuery,
  type PayeeSummary,
  type PaymentStatus,
} from '@/contract'
import { includesText } from '@/domain/includes-text'
import { compareNaturally } from '@/domain/natural-order'
import type { TrackedPayment } from './payments'

/** A payee as stored: with its whole account, and without what is worked out from its payments. One deleted is kept. */
export const SavedPayee = Payee.omit({ lastPaidAt: true, payments: true, openPayments: true }).extend({
  entityId: z.string(),
  account: z.string(),
  deleted: z.boolean().optional(),
})
export type SavedPayee = z.infer<typeof SavedPayee>

/** What an account starts with that says which bank or country it is in: a sort code, or an IBAN's first group. */
const ACCOUNT_START = /^(\d{2}-\d{2}-\d{2}|[A-Z]{2}\d{2}) /

/** Enough of an account to know it by: how it starts, if that says where it is, and its last four characters. */
function maskedAccount(account: string) {
  const [start = ''] = ACCOUNT_START.exec(account) ?? []
  const lastFour = account.replaceAll(' ', '').slice(-4)

  return `${start}••••${lastFour}`
}

/** The statuses in which money can still go to the payee. */
const OPEN_STATUSES = new Set<PaymentStatus>([
  PAYMENT_STATUS.awaiting_approval,
  PAYMENT_STATUS.approved,
  PAYMENT_STATUS.scheduled,
  PAYMENT_STATUS.processing,
])

/** The statuses of a payment that left and hasn't come back. */
const PAID_STATUSES = new Set<PaymentStatus>([PAYMENT_STATUS.sent, PAYMENT_STATUS.completed])

/** What goes to one payee, a payment in a batch under its batch's id and status. */
function paymentsTo(payeeId: string, payments: TrackedPayment[]): OpenPayment[] {
  return payments.flatMap((payment) => {
    const lines = payment.kind === PAYMENT_KIND.bulk ? payment.payments : [payment]

    return lines
      .filter((line) => line.payeeId === payeeId)
      .map(({ amount, currency }) => ({ id: payment.id, status: payment.status, amount, currency }))
  })
}

/** When money last left for the payee. */
function lastPaidAt(ids: Set<string>, payments: TrackedPayment[]) {
  return payments
    .filter(({ id, status }) => ids.has(id) && PAID_STATUSES.has(status))
    .flatMap(({ history }) => history.filter(({ type }) => type === PAYMENT_EVENT.sent).map(({ at }) => at))
    .toSorted()
    .at(-1)
}

/** A payee as a list shows it: its account masked, and what its entity's payments say about it. */
export function payeeListing(saved: SavedPayee, payments: TrackedPayment[]): Payee {
  const { entityId: _entityId, deleted: _deleted, ...payee } = saved
  const toPayee = paymentsTo(payee.id, payments)

  return {
    ...payee,
    account: maskedAccount(payee.account),
    lastPaidAt: lastPaidAt(new Set(toPayee.map(({ id }) => id)), payments),
    payments: toPayee.length,
    openPayments: toPayee.filter(({ status }) => OPEN_STATUSES.has(status)),
  }
}

/** Whether a payment to it that is still open stops it being deleted. One deleted already has nothing left to stop. */
export const deleteIsBlocked = (payee: SavedPayee, payments: TrackedPayment[]) =>
  !payee.deleted && payeeListing(payee, payments).openPayments.length > 0

/** What the payees are narrowed to; whatever is left out keeps every one. */
export type PayeeFilter = Omit<PayeesQuery, 'page' | 'pageSize'>

/** The payees that pass the search and every filter, by name. */
export const matchingPayees = (payees: SavedPayee[], { q = '', country, currency }: PayeeFilter) =>
  payees
    .filter(
      (payee) =>
        includesText(payee.name, q.trim()) &&
        (!country || payee.country === country) &&
        (!currency || payee.currency === currency),
    )
    .toSorted((a, b) => compareNaturally(a.name, b.name))

/** How many payees there are, and where: each country and currency once. */
export const payeeSummary = (payees: SavedPayee[]): PayeeSummary => ({
  total: payees.length,
  countries: [...new Set(payees.map(({ country }) => country))],
  currencies: [...new Set(payees.map(({ currency }) => currency))],
})
