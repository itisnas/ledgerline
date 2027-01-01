import { ClipboardList, Mail } from 'lucide-react'
import { APPLICATION_STATUS, type ApplicationSummary } from '@/contract'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { initialsOf } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { CardActions } from './card-actions'
import type { CardProps } from './card-columns'
import { Progress } from './card-progress'
import { IdChecks } from './id-checks'
import { WhatsLeft } from './whats-left'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'
import { STATUS_LABEL } from '@/web/lib/status'

function CardHeader({ application, headingId }: CardProps & { headingId: string }) {
  const subtitle = [application.reference, application.kind && ENTITY_KIND_LABEL[application.kind]]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex items-center gap-3 border-b border-line px-4.5 py-3.5">
      <ClipboardList aria-hidden="true" className="size-4 text-ink-muted" />
      <div className="flex flex-col gap-px">
        <div className="flex items-center gap-2">
          <h3 id={headingId} className="text-[15px] leading-5 font-semibold">
            {application.entityName}
          </h3>
          <StatusBadge status={STATUS_LABEL[application.status]} />
        </div>
        <span className="text-caption text-ink-muted">{subtitle}</span>
      </div>
      <span className="flex-1" />
      <CardActions application={application} />
    </div>
  )
}

function ContactFooter({ contact }: { contact: ApplicationSummary['contact'] }) {
  return (
    <div className="flex items-center gap-2 border-t border-line bg-paper px-4.5 py-2.5 text-caption text-ink-muted">
      <Avatar initials={initialsOf(contact.name)} className="size-5" />
      <span>
        Your onboarding contact: <span className="font-medium text-ink">{contact.name}</span>
      </span>
      <span className="flex-1" />
      <Mail aria-hidden="true" className="size-3.5" />
      <a href={`mailto:${contact.email}`} className="link">
        {contact.email}
      </a>
      <span className="tabular-nums">· {contact.phone}</span>
    </div>
  )
}

/**
 * One open application (canvas "Global / Applications"): where it is, who it waits on, what's left, and the ID checks.
 */
export function ApplicationCard({ application }: CardProps) {
  const needsYou = application.status === APPLICATION_STATUS.more_information_needed
  const headingId = `application-${application.id}`

  return (
    <article aria-labelledby={headingId} className={cn('card overflow-hidden', needsYou && 'border-warning')}>
      <CardHeader application={application} headingId={headingId} />
      <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.95fr)] max-[1359px]:grid-cols-2">
        <Progress application={application} />
        <WhatsLeft application={application} />
        <IdChecks application={application} />
      </div>
      <ContactFooter contact={application.contact} />
    </article>
  )
}
