import type { SinglePayment, SinglePaymentDetails } from '@/contract'
import { APPROVE_PAYMENTS, EXPORT, MAKE_PAYMENTS, type Permission } from '@/domain/banking/access'
import { paymentActions, type PaymentAction } from '@/domain/banking/payment-progress'
import { Can, Refused } from '@/web/components/access'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'

interface ActionLook {
  label: string
  variant: 'primary' | 'secondary'
  permission: Permission
}

const LOOK: Record<PaymentAction, ActionLook> = {
  reject: { label: 'Reject', variant: 'secondary', permission: APPROVE_PAYMENTS },
  approve: { label: 'Approve', variant: 'primary', permission: APPROVE_PAYMENTS },
  cancel: { label: 'Cancel payment', variant: 'secondary', permission: MAKE_PAYMENTS },
  download: { label: 'Download confirmation', variant: 'secondary', permission: EXPORT },
  repeat: { label: 'Repeat payment', variant: 'primary', permission: MAKE_PAYMENTS },
}

/** None of them is built yet; an approval above the user's limit says that instead. */
function reasonAgainst(action: PaymentAction, { approvers }: SinglePaymentDetails, userId: string) {
  const overLimit = action === 'approve' && !approvers.some(({ id }) => id === userId)

  return overLimit ? 'Exceeds your approval limit.' : 'Not available yet.'
}

interface PaymentFooterProps {
  /** As its row has it, until its own answer is here. */
  payment: SinglePayment
  details: SinglePaymentDetails | undefined
  userId: string
}

/** What the user can do with the payment, by its status and who made it; by their role and limit, whether it's disabled. */
export function PaymentFooter({ payment, details, userId }: PaymentFooterProps) {
  const actions = paymentActions({ ...payment, history: details?.history ?? [] }, userId)
  if (!actions.length) return null

  return (
    // An entity that is closed or suspended hides its actions, and then the footer with them.
    <div className="sheet-footer empty:hidden">
      {actions.map((action) => {
        const { label, variant, permission } = LOOK[action]
        if (!details) return <Skeleton key={action} className="h-8 w-24" />

        return (
          <Can key={action} do={permission}>
            <Refused reason={reasonAgainst(action, details, userId)}>
              <Button variant={variant}>{label}</Button>
            </Refused>
          </Can>
        )
      })}
    </div>
  )
}
