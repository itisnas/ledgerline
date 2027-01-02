import { z } from 'zod'
import {
  PAYMENT_EVENT,
  PAYMENT_KIND,
  PAYMENT_STATUS,
  Person,
  Role,
  type AwaitingApproval,
  type Payment,
  type PaymentDetails,
} from '@/contract'
import { personOf } from '@/domain/names'
import { APPROVE_PAYMENTS, roleMay } from './access'
import { balanceEstimate } from './balances'
import { totalsOf, type TrackedPayment } from './payments'

/** How many items wait, for a count badge: a bulk batch is one item, however many payments it holds. */
export const itemsAwaiting = ({ payments, batches }: AwaitingApproval) => payments + batches

/** The most one approval is enough for, in pence (spec: approval rules). */
const ONE_APPROVAL_LIMIT = 10_000_00

/** Someone in an entity, with their role there and the most they may approve, in pence; absent is no limit. */
export const Approver = Person.extend({ role: Role, approvalLimit: z.number().int().optional() })
export type Approver = z.infer<typeof Approver>

/** What a payment is worth in pounds, in pence: a batch, all its currencies together. */
const worthInPounds = (payment: Payment) => balanceEstimate(totalsOf(payment), 'GBP')

export const approvalsNeeded = (payment: Payment) => (worthInPounds(payment) > ONE_APPROVAL_LIMIT ? 2 : 1)

const approvedAlready = ({ history }: TrackedPayment, { id }: Person) =>
  history.some(({ type, by }) => type === PAYMENT_EVENT.approved && by?.id === id)

/** Whether it waits for this person: never one they created or approved already, nor one above their limit. */
function canApprove(payment: TrackedPayment, approver: Approver) {
  if (payment.status !== PAYMENT_STATUS.awaiting_approval) return false
  if (!roleMay(approver.role, APPROVE_PAYMENTS)) return false
  if (payment.createdBy.id === approver.id || approvedAlready(payment, approver)) return false

  return worthInPounds(payment) <= (approver.approvalLimit ?? Infinity)
}

/** Who in the team can still approve it. */
export const approversLeft = (payment: TrackedPayment, team: Approver[]) =>
  team.filter((approver) => canApprove(payment, approver)).map(personOf)

/** A payment opened on its own, for the entity's team. */
export const paymentDetails = (payment: TrackedPayment, team: Approver[]): PaymentDetails => ({
  ...payment,
  approvalsNeeded: approvalsNeeded(payment),
  approvers: approversLeft(payment, team),
})

/** What waits for this person's approval: single payments and bulk batches, each batch counted once. */
export function awaitingApproval(payments: TrackedPayment[], approver: Approver): AwaitingApproval {
  const waiting = payments.filter((payment) => canApprove(payment, approver))

  return {
    payments: waiting.filter(({ kind }) => kind === PAYMENT_KIND.single).length,
    batches: waiting.filter(({ kind }) => kind === PAYMENT_KIND.bulk).length,
  }
}
