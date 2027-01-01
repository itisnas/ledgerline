import { PAYMENT_KIND, PAYMENT_STATUS, type AwaitingApproval, type Payment, type Role } from '@/contract'
import { APPROVE_PAYMENTS, roleMay } from './access'

/** How many items wait, for a count badge: a bulk batch is one item, however many payments it holds. */
export const itemsAwaiting = ({ payments, batches }: AwaitingApproval) => payments + batches

/** Who might approve: their id, and their role in the payments' entity. */
type Approver = { id: string; role: Role }

// ponytail: counts payments above the approver's limit too; approval limits arrive with Approvals (6.x).
/**
 * What waits for this person's approval: single payments and bulk batches, each batch counted once. Never one they
 * created, which someone else must approve.
 */
export function awaitingApproval(payments: Payment[], approver: Approver): AwaitingApproval {
  if (!roleMay(approver.role, APPROVE_PAYMENTS)) return { payments: 0, batches: 0 }

  const waiting = payments.filter(
    ({ status, createdBy }) => status === PAYMENT_STATUS.awaiting_approval && createdBy.id !== approver.id,
  )

  return {
    payments: waiting.filter(({ kind }) => kind === PAYMENT_KIND.single).length,
    batches: waiting.filter(({ kind }) => kind === PAYMENT_KIND.bulk).length,
  }
}
