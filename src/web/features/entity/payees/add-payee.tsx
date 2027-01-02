import type { ReactNode } from 'react'
import { MANAGE_PAYEES } from '@/domain/banking/access'
import { Can, Refused } from '@/web/components/access'
import { Button } from '@/web/components/button'

/** Starts a new payee, for whoever may; its form is still to come (slice 5.5). */
export function AddPayee({ children }: { children: ReactNode }) {
  return (
    <Can do={MANAGE_PAYEES}>
      <Refused reason="Not available yet.">
        <Button>{children}</Button>
      </Refused>
    </Can>
  )
}
