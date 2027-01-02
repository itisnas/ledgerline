import {
  PAYMENT_EVENT,
  PAYMENT_STATUS,
  type PaymentEvent,
  type PaymentEventType,
  type SinglePaymentDetails,
} from '@/contract'
import { approvalsGiven } from '@/domain/banking/approvals'
import { stepsToCome, wasSent } from '@/domain/banking/payment-progress'
import { RAIL_LABEL } from '@/web/lib/banking-labels'
import { formatDate, formatDateTime, plural } from '@/web/lib/format'
import { STATUS_LABEL, STATUS_TONE, TONE_TEXT } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { nameFor } from './person-name'

interface Step {
  title: string
  /** Who or what did it, and when; what it waits for; or whether it is next. */
  below: string
}

const TITLE: Record<PaymentEventType, string> = {
  created: 'Created',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  processing: 'Processing',
  sent: 'Sent',
  completed: 'Completed',
  failed: 'Failed',
}

function titleOf(event: PaymentEvent, payment: SinglePaymentDetails) {
  if (event.type === PAYMENT_EVENT.approved && payment.approvalsNeeded > 1) {
    return `Approved ${approvalsGiven(payment).indexOf(event) + 1} of ${payment.approvalsNeeded}`
  }
  if (event.type === PAYMENT_EVENT.failed && wasSent(payment)) return 'Failed · returned by beneficiary bank'

  return TITLE[event.type]
}

/** Who did it, or how the bank did. */
function doneBy({ type, by }: PaymentEvent, { rail }: SinglePaymentDetails, userId: string) {
  if (by) return nameFor(by, userId)
  if (type === PAYMENT_EVENT.sent) return RAIL_LABEL[rail]
  if (type === PAYMENT_EVENT.completed) return 'Received by beneficiary bank'
}

function happened(event: PaymentEvent, payment: SinglePaymentDetails, userId: string): Step {
  const below = [doneBy(event, payment, userId), formatDateTime(event.at)].filter(Boolean).join(' · ')

  return { title: titleOf(event, payment), below }
}

/** What it waits for now, when that is someone's approval or a day. */
function waitingFor(payment: SinglePaymentDetails): Step[] {
  const { status, scheduledFor, approvalsNeeded, approvers } = payment

  if (status === PAYMENT_STATUS.awaiting_approval) {
    const given = approvalsGiven(payment).length
    const names = approvers.map(({ name }) => name).join(', ')

    return [
      {
        title: `Waiting for ${plural(approvalsNeeded - given, given ? 'more approval' : 'approval')}`,
        below: names ? `Approvers: ${names}` : 'Nobody can approve it at the moment',
      },
    ]
  }
  if (scheduledFor) return [{ title: 'Scheduled', below: `for ${formatDate(scheduledFor)}` }]

  return []
}

interface PaymentTimelineProps {
  payment: SinglePaymentDetails
  userId: string
}

/** What has happened to a payment, where it is now and what is still to come (canvas Payments). */
export function PaymentTimeline({ payment, userId }: PaymentTimelineProps) {
  const reached = [...payment.history.map((event) => happened(event, payment, userId)), ...waitingFor(payment)]
  const toCome = stepsToCome(payment.status).map((type, index): Step => ({
    title: TITLE[type],
    below: index ? '—' : 'Next',
  }))
  const now = reached.length - 1
  const over = toCome.length === 0
  const nowDot = cn('is-now', over && 'is-over', TONE_TEXT[STATUS_TONE[STATUS_LABEL[payment.status]]])

  return (
    <section className="flex flex-col gap-2.5">
      <h3 id="payment-timeline" className="text-card-title font-semibold">
        Timeline
      </h3>
      <ol aria-labelledby="payment-timeline" className="flex flex-col">
        {[...reached, ...toCome].map(({ title, below }, index) => (
          <li
            key={title}
            aria-current={index === now ? 'step' : undefined}
            className={cn('timeline-item pb-3', index < now && 'is-past')}
          >
            <span aria-hidden="true" className={cn('timeline-dot', index === now && nowDot)} />
            <span className="flex min-w-0 flex-col">
              <span className={cn(index === now && 'font-medium', index > now && 'text-ink-muted')}>{title}</span>
              <span className="text-caption text-ink-muted">{below}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
