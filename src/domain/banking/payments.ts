import type { Payment, PaymentCounts, PaymentStatus } from '@/contract'

/** How many payments each tab of the Payments page shows (spec: Payments): a bulk batch is one, whatever it holds. */
export function paymentCounts(payments: Payment[]): PaymentCounts {
  const inStatus = (status: PaymentStatus) => payments.filter((payment) => payment.status === status).length

  return {
    all: payments.length,
    awaitingApproval: inStatus('Awaiting approval'),
    scheduled: inStatus('Scheduled'),
    drafts: inStatus('Draft'),
    failed: inStatus('Failed'),
  }
}
