import type { Payment, PaymentDetails } from '@/contract'
import { APPROVE_PAYMENTS, EXPORT, MAKE_PAYMENTS, type Permission } from '@/domain/banking/access'
import { paymentActions, type PaymentAction } from '@/domain/banking/payment-progress'
import { Can, Refused } from '@/web/components/access'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'
import { NOUN } from './payment-rows'

interface ActionLook {
  label: (noun: string) => string
  variant: 'primary' | 'secondary'
  permission: Permission
}

const LOOK: Record<PaymentAction, ActionLook> = {
  reject: { label: () => 'Reject', variant: 'secondary', permission: APPROVE_PAYMENTS },
  approve: { label: () => 'Approve', variant: 'primary', permission: APPROVE_PAYMENTS },
  cancel: { label: (noun) => `Cancel ${noun}`, variant: 'secondary', permission: MAKE_PAYMENTS },
  download: { label: () => 'Download confirmation', variant: 'secondary', permission: EXPORT },
  repeat: { label: (noun) => `Repeat ${noun}`, variant: 'primary', permission: MAKE_PAYMENTS },
}

/** None of them is built yet; an approval above the user's limit says that instead. */
function reasonAgainst(action: PaymentAction, { approvers }: PaymentDetails, userId: string) {
  const overLimit = action === 'approve' && !approvers.some(({ id }) => id === userId)

  return overLimit ? 'Exceeds your approval limit.' : 'Not available yet.'
}

interface PaymentFooterProps {
  /** As its row has it, until its own answer is here. */
  payment: Payment
  details: PaymentDetails | undefined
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
              <Button variant={variant}>{label(NOUN[payment.kind])}</Button>
            </Refused>
          </Can>
        )
      })}
    </div>
  )
}
