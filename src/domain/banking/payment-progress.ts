import {
  PAYMENT_EVENT,
  PAYMENT_STATUS,
  type PaymentEventType,
  type PaymentStatus,
  type SinglePayment,
} from '@/contract'
import { approvedAlready } from './approvals'
import type { TrackedPayment } from './payments'

const { approved, processing, sent, completed } = PAYMENT_EVENT

/** What is still ahead of a payment, in order; nothing once it is over, however it ended. */
const STEPS_TO_COME: Record<PaymentStatus, PaymentEventType[]> = {
  draft: [approved, processing, sent, completed],
  awaiting_approval: [processing, sent, completed],
  approved: [processing, sent, completed],
  scheduled: [processing, sent, completed],
  processing: [sent, completed],
  sent: [completed],
  completed: [],
  failed: [],
  rejected: [],
  cancelled: [],
}

export const stepsToCome = (status: PaymentStatus) => STEPS_TO_COME[status]

/** Whether its money left the account; a failure after that is a return. */
export const wasSent = ({ history }: Pick<TrackedPayment, 'history'>) =>
  history.some(({ type }) => type === PAYMENT_EVENT.sent)

/** What someone can do with a payment they have open. */
export type PaymentAction = 'approve' | 'reject' | 'cancel' | 'download' | 'repeat'

/** Until the bank starts on it, whoever made it may take it back. */
const CANCELLABLE: PaymentStatus[] = [
  PAYMENT_STATUS.draft,
  PAYMENT_STATUS.awaiting_approval,
  PAYMENT_STATUS.approved,
  PAYMENT_STATUS.scheduled,
]

/** What a payment offers someone (spec: payment side sheet), the main action last; their role and limit are asked apart. */
export function paymentActions(
  payment: Pick<SinglePayment, 'status' | 'createdBy'> & Pick<TrackedPayment, 'history'>,
  userId: string,
): PaymentAction[] {
  const { status, createdBy } = payment

  if (createdBy.id === userId && CANCELLABLE.includes(status)) return ['cancel']
  if (status === PAYMENT_STATUS.awaiting_approval) return approvedAlready(payment, userId) ? [] : ['reject', 'approve']
  if (status === PAYMENT_STATUS.completed) return ['download', 'repeat']
  if (status === PAYMENT_STATUS.failed) return ['repeat']

  return []
}
