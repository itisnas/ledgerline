import type { Entity } from '@/contract'
import { isInactive, MAKE_PAYMENTS } from '@/domain/banking/access'
import { Can } from '@/web/components/access'
import { ButtonLink } from '@/web/components/button-link'
import { PanelEmpty } from '@/web/components/panel-empty'

/** A payment's window, its arrow in brass (canvas PaymentsEmpty). */
function PaymentWindow() {
  return (
    <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="92" height="64" rx="8" stroke="var(--line)" strokeWidth="2" />
      <path d="M14 28h92" stroke="var(--line)" strokeWidth="2" />
      <path d="M28 46h40M28 58h24" stroke="var(--control)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="88" cy="52" r="10" stroke="var(--brass)" strokeWidth="2" />
      <path
        d="M84 52h8M89 48l3 4-3 4"
        stroke="var(--brass)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** In place of the tabs and table until an entity makes its first payment (canvas PaymentsEmpty). */
export function NoPayments({ entity }: { entity: Entity }) {
  const params = { entityId: entity.id }
  const inactive = isInactive(entity)

  return (
    <section aria-label="Payments" className="card flex min-h-140">
      <PanelEmpty
        title={inactive ? 'No payments' : 'No payments yet'}
        illustration={<PaymentWindow />}
        action={
          <Can do={MAKE_PAYMENTS}>
            <div className="flex gap-2">
              <ButtonLink to="/entities/$entityId/payments/new" params={params} variant="primary">
                Make your first payment
              </ButtonLink>
              <ButtonLink to="/entities/$entityId/payments/bulk" params={params} variant="secondary">
                Upload a bulk file
              </ButtonLink>
            </div>
          </Can>
        }
      >
        {inactive
          ? `${entity.name} made no payments while it was active.`
          : `Payments you send from ${entity.name} appear here, with their status and who approved them.`}
      </PanelEmpty>
    </section>
  )
}
