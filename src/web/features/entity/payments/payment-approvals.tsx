import type { PaymentDetails } from '@/contract'
import { APPROVE_PAYMENTS, MAKE_PAYMENTS } from '@/domain/banking/access'
import { approvalsGiven, approvedAlready, ONE_APPROVAL_LIMIT } from '@/domain/banking/approvals'
import { Can } from '@/web/components/access'
import { formatChoice, formatList, plural } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { cn } from '@/web/lib/utils'
import { NOUN } from './payment-rows'

const pounds = (amount: number) => `${formatAmount(amount, 'GBP')} GBP`

const namesOf = (people: { name: string }[]) => people.map(({ name }) => name)

/** Who has approved it, and who it waits for. */
function progressOf(payment: PaymentDetails) {
  const { approvalsNeeded, approvers } = payment
  const given = approvalsGiven(payment).flatMap(({ by }) => by ?? [])

  if (given.length) return `${formatList(namesOf(given))} approved · waiting for ${approvalsNeeded - given.length} more`

  const waiting = `Waiting for ${plural(approvalsNeeded, 'approval')}`

  return approvers.length ? `${waiting} from ${formatChoice(namesOf(approvers))}` : waiting
}

interface PaymentApprovalsProps {
  payment: PaymentDetails
  userId: string
  /** In pence; absent is no limit. */
  approvalLimit: number | undefined
}

/** Why the user can approve it, or can't. */
function permissionOf({ payment, userId, approvalLimit }: PaymentApprovalsProps) {
  const noun = NOUN[payment.kind]
  if (approvedAlready(payment, userId)) return `You approved this ${noun}.`

  const limit = approvalLimit !== undefined && `Your approval limit is ${pounds(approvalLimit)}`
  const mayApprove = payment.approvers.some(({ id }) => id === userId)
  if (!mayApprove) return limit && `${limit}, and this ${noun} is worth more.`

  const notTheirs = `You didn’t create this ${noun}, so you can approve it.`

  return limit ? `${limit}. ${notTheirs}` : notTheirs
}

/** How many approvals a waiting payment has of those it needs, and the user's own part in it (canvas Payments). */
export function PaymentApprovals(props: PaymentApprovalsProps) {
  const { payment, userId } = props
  const { approvalsNeeded, createdBy } = payment
  const given = approvalsGiven(payment).length

  return (
    <section aria-labelledby="payment-approvals" className="inset-box flex flex-col gap-2 px-3.5 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="payment-approvals" className="font-semibold">
          {`${given} of ${plural(approvalsNeeded, 'approval')}`}
        </h3>
        {approvalsNeeded > 1 && (
          <span className="text-caption text-ink-muted">{`Over ${pounds(ONE_APPROVAL_LIMIT)} needs two`}</span>
        )}
      </div>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: approvalsNeeded }, (_, index) => (
          <span
            key={index}
            className={cn('h-1 flex-1 rounded-full', index < given ? 'bg-primary-text' : 'bg-neutral-bg')}
          />
        ))}
      </div>
      <p>{progressOf(payment)}</p>
      {createdBy.id === userId ? (
        <Can do={MAKE_PAYMENTS} otherwise="hide">
          <p className="text-caption text-ink-muted">
            You created this {NOUN[payment.kind]}, so someone else must approve it. You can cancel it until it starts
            processing.
          </p>
        </Can>
      ) : (
        <Can do={APPROVE_PAYMENTS} otherwise="hide">
          <p className="text-caption text-ink-muted">{permissionOf(props)}</p>
        </Can>
      )}
    </section>
  )
}
