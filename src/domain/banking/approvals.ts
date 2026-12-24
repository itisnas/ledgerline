import type { AwaitingApproval, Payment, PaymentKind, Role } from '@/contract'
import { APPROVE_PAYMENTS, roleMay } from './access'

/** How many items wait, for a count badge: a bulk batch is one item, however many payments it holds. */
export const itemsAwaiting = ({ payments, batches }: AwaitingApproval) => payments + batches

const waiting = (payments: Payment[], kind: PaymentKind) =>
  payments.filter((payment) => payment.kind === kind && payment.status === 'Awaiting approval').length

// ponytail: counts every payment awaiting approval; approval limits and "not your own" arrive with Approvals (6.x).
/** What waits for this role's approval: single payments and bulk batches, each batch counted once. */
export function awaitingApproval(payments: Payment[], role: Role): AwaitingApproval {
  if (!roleMay(role, APPROVE_PAYMENTS)) return { payments: 0, batches: 0 }

  return { payments: waiting(payments, 'Single'), batches: waiting(payments, 'Bulk') }
}
