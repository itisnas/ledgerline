import { Check, X } from 'lucide-react'
import {
  PAYMENT_EVENT,
  PAYMENT_KIND,
  PAYMENT_STATUS,
  type PaymentDetails,
  type PaymentEvent,
  type PaymentEventType,
  type PaymentStatus,
} from '@/contract'
import { approvalsGiven } from '@/domain/banking/approvals'
import { stepsToCome, wasSent } from '@/domain/banking/payment-progress'
import { RAIL_LABEL } from '@/web/lib/banking-labels'
import { formatDate, formatDateTime, plural } from '@/web/lib/format'
import { STATUS_LABEL, STATUS_TONE, TONE_CLASS } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { nameFor } from './person-name'

interface Step {
  title: string
  /** When it happened, or that it is next. */
  when?: string
  /** Who or what did it, or what it waits for. */
  below?: string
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

function titleOf(event: PaymentEvent, payment: PaymentDetails) {
  if (event.type === PAYMENT_EVENT.approved && payment.approvalsNeeded > 1) {
    return `Approved ${approvalsGiven(payment).indexOf(event) + 1} of ${payment.approvalsNeeded}`
  }

  return TITLE[event.type]
}

/** Who did it, or how the bank did. */
function doneBy({ type, by }: PaymentEvent, payment: PaymentDetails, userId: string) {
  if (by) return nameFor(by, userId)
  // A batch's payments each go their own way, to their own bank.
  if (payment.kind === PAYMENT_KIND.bulk) return undefined
  if (type === PAYMENT_EVENT.sent) return RAIL_LABEL[payment.rail]
  if (type === PAYMENT_EVENT.completed) return 'Received by beneficiary bank'
  if (type === PAYMENT_EVENT.failed && wasSent(payment)) return 'Returned by beneficiary bank'
}

/** What it waits for now, when that is someone's approval or a day. */
function waitingFor(payment: PaymentDetails): Step[] {
  const { status, approvalsNeeded, approvers } = payment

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
  if (payment.kind === PAYMENT_KIND.single && payment.scheduledFor) {
    return [{ title: 'Scheduled', below: `for ${formatDate(payment.scheduledFor)}` }]
  }

  return []
}

/** A tick or a cross once a step is settled; a dot while it isn't. */
function MarkerIcon({ step, status }: { step: 'done' | 'now' | 'to-come'; status: PaymentStatus }) {
  if (step === 'done' || status === PAYMENT_STATUS.completed) return <Check className="size-2.5" strokeWidth={3} />
  if (step === 'now' && stepsToCome(status).length === 0) return <X className="size-2.5" strokeWidth={3} />

  return <span className="size-1.5 rounded-full bg-current" />
}

interface PaymentTimelineProps {
  payment: PaymentDetails
  userId: string
}

/** What has happened to a payment, where it is now and what is still to come (canvas Payments). */
export function PaymentTimeline({ payment, userId }: PaymentTimelineProps) {
  const { status, history } = payment
  const happened = history.map((event): Step => ({
    title: titleOf(event, payment),
    when: formatDateTime(event.at),
    below: doneBy(event, payment, userId),
  }))
  const toCome = stepsToCome(status).map((type, index): Step => ({
    title: TITLE[type],
    when: index === 0 ? 'Next' : undefined,
  }))
  const reached = [...happened, ...waitingFor(payment)]

  const placeOf = (index: number) => {
    if (index < reached.length - 1) return 'done'

    return index === reached.length - 1 ? 'now' : 'to-come'
  }
  const markerColour = {
    done: TONE_CLASS.success,
    now: TONE_CLASS[STATUS_TONE[STATUS_LABEL[status]]],
    'to-come': 'text-control',
  }

  return (
    <section className="flex flex-col gap-2.5">
      <h3 id="payment-timeline" className="text-card-title font-semibold">
        Timeline
      </h3>
      <ol aria-labelledby="payment-timeline" className="flex flex-col">
        {[...reached, ...toCome].map(({ title, when, below }, index) => {
          const place = placeOf(index)

          return (
            <li
              key={title}
              aria-current={place === 'now' ? 'step' : undefined}
              className={cn('progress-step', place === 'done' && 'is-done')}
            >
              <span aria-hidden="true" className={cn('progress-marker', markerColour[place])}>
                <MarkerIcon step={place} status={status} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex justify-between gap-3 leading-5.5">
                  <span className={cn(place === 'now' && 'font-medium', place === 'to-come' && 'text-ink-muted')}>
                    {title}
                  </span>
                  <span className="shrink-0 text-caption leading-5.5 text-ink-muted tabular-nums">{when}</span>
                </span>
                {below && <span className="text-caption text-ink-muted">{below}</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
