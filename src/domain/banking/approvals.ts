import type { AwaitingApproval, Payment, Role } from '@/contract'
import { APPROVE_PAYMENTS, roleMay } from './access'

/** How many items wait, for a count badge: a bulk batch is one item, however many payments it holds. */
export const itemsAwaiting = ({ payments, batches }: AwaitingApproval) => payments + batches

/** Who might approve: their name, and their role in the payments' entity. */
type Approver = { name: string; role: Role }

// ponytail: counts payments above the approver's limit too; approval limits arrive with Approvals (6.x).
/**
 * What waits for this person's approval: single payments and bulk batches, each batch counted once. Never one they
 * created, which someone else must approve.
 */
export function awaitingApproval(payments: Payment[], approver: Approver): AwaitingApproval {
  if (!roleMay(approver.role, APPROVE_PAYMENTS)) return { payments: 0, batches: 0 }

  const waiting = payments.filter(
    ({ status, createdBy }) => status === 'Awaiting approval' && createdBy !== approver.name,
  )

  return {
    payments: waiting.filter(({ kind }) => kind === 'Single').length,
    batches: waiting.filter(({ kind }) => kind === 'Bulk').length,
  }
}
