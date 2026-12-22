import { useId } from 'react'
import type { Contact } from '@/contract'
import { Avatar } from '@/web/components/avatar'
import { initialsOf } from '@/web/lib/format'

// The demo has one onboarding team, so its role and hours are fixed copy, not data.
const CONTACT_ROLE = 'Onboarding manager, Ledgerline'
const CONTACT_HOURS = 'Mon–Fri, 09:00–17:30'

export function OverviewAside({ contact, nextSteps }: { contact: Contact; nextSteps: string[] }) {
  const contactId = useId()
  const nextId = useId()

  return (
    <aside className="overview-aside">
      <section aria-labelledby={contactId} className="card flex flex-col gap-3 p-4">
        <h2 id={contactId} className="text-card-title font-semibold">
          Your onboarding contact
        </h2>
        <div className="flex items-center gap-2.5">
          <Avatar initials={initialsOf(contact.name)} tone="neutral" className="size-8 text-table" />
          <div className="flex flex-col">
            <span className="text-table font-medium">{contact.name}</span>
            <span className="text-caption text-ink-muted">{CONTACT_ROLE}</span>
          </div>
        </div>
        <div className="flex flex-col gap-1 text-table">
          <a href={`mailto:${contact.email}`} className="link self-start">
            {contact.email}
          </a>
          <span className="text-ink-muted tabular-nums">
            {contact.phone} · {CONTACT_HOURS}
          </span>
        </div>
      </section>
      <section aria-labelledby={nextId} className="card flex flex-col gap-3 p-4">
        <h2 id={nextId} className="text-card-title font-semibold">
          What happens next
        </h2>
        <ol className="flex list-decimal flex-col gap-2 ps-[18px] text-table">
          {nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </aside>
  )
}
