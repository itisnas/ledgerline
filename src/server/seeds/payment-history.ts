import {
  FAILURE_REASON,
  PAYMENT_EVENT,
  type BankDetails,
  type BulkPayment,
  type Payment,
  type PaymentEvent,
  type PaymentStatus,
  type Person,
  type SinglePayment,
} from '@/contract'
import { approvalsNeeded } from '@/domain/banking/approvals'
import type { TrackedPayment } from '@/domain/banking/payments'
import { BETA, DELTA, EPSILON, GAMMA, ZETA } from './entity-ids'
import { ANDREW, PRIYA, TOM } from './user-ids'

/** What happened to a payment, before it is given its time. */
type Step = Omit<PaymentEvent, 'at'>

const PROCESSING: Step = { type: PAYMENT_EVENT.processing }
const SENT: Step = { type: PAYMENT_EVENT.sent }
const COMPLETED: Step = { type: PAYMENT_EVENT.completed }

const GRACE: Person = { id: 'u-grace', name: 'Grace Lindley' }

/** Who approved each entity's payments, the first alone when one is enough; Acme's are PRIYA and ANDREW. */
const APPROVERS: Record<string, Person[]> = {
  [BETA]: [ANDREW, GRACE],
  [GAMMA]: [ANDREW, GRACE],
  [EPSILON]: [
    { id: 'u-leah', name: 'Leah Brandt' },
    { id: 'u-omar', name: 'Omar Said' },
  ],
  [ZETA]: [
    { id: 'u-peter', name: 'Peter Voss' },
    { id: 'u-ingrid', name: 'Ingrid Solberg' },
  ],
  [DELTA]: [
    { id: 'u-claire', name: 'Claire Dunn' },
    { id: 'u-martin', name: 'Martin Hale' },
  ],
}

/** The histories the canvas writes out, after their creation. */
const WRITTEN: Record<string, PaymentEvent[]> = {
  'PAY-10482': [{ type: PAYMENT_EVENT.approved, at: '2026-12-14T09:05:00Z', by: PRIYA }],
  'PAY-10477': [
    { type: PAYMENT_EVENT.approved, at: '2026-12-12T15:58:00Z', by: ANDREW },
    { ...PROCESSING, at: '2026-12-12T15:59:00Z' },
    { ...SENT, at: '2026-12-12T16:00:00Z' },
    { type: PAYMENT_EVENT.failed, at: '2026-12-14T09:41:00Z', failure: FAILURE_REASON.beneficiary_account_closed },
  ],
  'PAY-10469': [
    { type: PAYMENT_EVENT.approved, at: '2026-12-09T12:02:00Z', by: TOM },
    { ...PROCESSING, at: '2026-12-09T12:03:00Z' },
    { ...SENT, at: '2026-12-09T14:10:00Z' },
    { ...COMPLETED, at: '2026-12-10T09:26:00Z' },
  ],
}

/** The other payments that failed, both before the money left: neither has a line in the ledger. */
const FAILURES: Record<string, PaymentEvent['failure']> = {
  'PAY-10463': FAILURE_REASON.invalid_iban,
  'PAY-10459': FAILURE_REASON.rejected_by_beneficiary_bank,
}

/** What happened to a payment after it was created, for it to have its status. */
function stepsOf(payment: Payment): Step[] {
  const approvers = APPROVERS[payment.entityId] ?? [PRIYA, ANDREW]
  const approved = approvers
    .slice(0, approvalsNeeded(payment))
    .map((by): Step => ({ type: PAYMENT_EVENT.approved, by }))

  const steps: Record<PaymentStatus, Step[]> = {
    draft: [],
    awaiting_approval: [],
    approved,
    scheduled: approved,
    processing: [...approved, PROCESSING],
    sent: [...approved, PROCESSING, SENT],
    completed: [...approved, PROCESSING, SENT, COMPLETED],
    failed: [...approved, PROCESSING, { type: PAYMENT_EVENT.failed, failure: FAILURES[payment.id] }],
    rejected: [{ type: PAYMENT_EVENT.rejected, by: approvers[0] }],
    cancelled: [{ type: PAYMENT_EVENT.cancelled, by: payment.createdBy }],
  }

  return steps[payment.status]
}

const MOST_BETWEEN_STEPS_MS = 12 * 60_000

/** The steps timed from its creation to its last update: a few minutes apart, and the last one at the update. */
function timed(steps: Step[], { createdAt, updatedAt }: Payment): PaymentEvent[] {
  const start = Date.parse(createdAt)
  const apart = Math.min((Date.parse(updatedAt) - start) / steps.length, MOST_BETWEEN_STEPS_MS)

  return steps.map((step, i) => ({
    ...step,
    at: i === steps.length - 1 ? updatedAt : new Date(start + apart * (i + 1)).toISOString(),
  }))
}

/** A payment as its seed writes it, with no history yet. */
export type SeededPayment = (SinglePayment & BankDetails) | BulkPayment

/** A seeded payment with what has happened to it. */
export function withHistory(payment: SeededPayment): TrackedPayment {
  const created: PaymentEvent = { type: PAYMENT_EVENT.created, at: payment.createdAt, by: payment.createdBy }

  return { ...payment, history: [created, ...(WRITTEN[payment.id] ?? timed(stepsOf(payment), payment))] }
}
