import type { Entity } from '@/contract'
import { isInactive } from '@/domain/banking/access'
import { PanelEmpty } from '@/web/components/panel-empty'
import { AddPayee } from './add-payee'

/** An address card, its person in brass. */
function PayeeCard() {
  return (
    <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="92" height="64" rx="8" stroke="var(--line)" strokeWidth="2" />
      <path d="M64 34h28M64 46h20" stroke="var(--control)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="34" r="8" stroke="var(--brass)" strokeWidth="2" />
      <path d="M26 58c2-8 8-11 14-11s12 3 14 11" stroke="var(--brass)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** In place of the table until an entity saves its first payee. */
export function NoPayees({ entity }: { entity: Entity }) {
  const inactive = isInactive(entity)

  return (
    <section aria-label="Payees" className="card flex min-h-140">
      <PanelEmpty
        title={inactive ? 'No payees' : 'No payees yet'}
        illustration={<PayeeCard />}
        action={<AddPayee>Add your first payee</AddPayee>}
      >
        {inactive
          ? `${entity.name} saved no payees while it was active.`
          : `The people and businesses ${entity.name} pays appear here, with their bank details.`}
      </PanelEmpty>
    </section>
  )
}
