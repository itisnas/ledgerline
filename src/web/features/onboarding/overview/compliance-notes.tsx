import { Link } from '@tanstack/react-router'
import { CircleX, FileText, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Application } from '@/contract'
import { openRequests } from '@/domain/onboarding/applications'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { ToneBadge } from '@/web/components/badges'
import { buttonVariants } from '@/web/components/button-variants'
import { formatDate, formatDateTime, plural } from '@/web/lib/format'
import { required } from '../required'
import { SECTIONS } from '../section-list'
import { cn } from '@/web/lib/utils'

/** The card's heading: what's still needed, or that nothing is. */
function requestsTitle(open: number) {
  if (open === 0) return 'Every request is answered. Resubmit when you’re ready.'

  return `We need ${plural(open, 'more thing')} before we can finish our review`
}

/** A request is a warning: the review waits on it. A decision is final, so danger. */
const NOTE_ICON: Record<'warning' | 'danger', string> = {
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
}

interface NoteCardProps {
  label: string
  tone: 'warning' | 'danger'
  icon: LucideIcon
  title: string
  caption: string
  badge: ReactNode
  children: ReactNode
}

function NoteCard({ label, tone, icon: Icon, title, caption, badge, children }: NoteCardProps) {
  return (
    <section aria-label={label} className="card overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <span className={cn('icon-tile', NOTE_ICON[tone])}>
          <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-card-title font-semibold">{title}</h2>
          <span className="text-caption text-ink-muted">{caption}</span>
        </div>
        {badge}
      </div>
      {children}
    </section>
  )
}

interface NoteRowProps {
  icon: LucideIcon
  title: string
  text: string
  children: ReactNode
}

/** One item under a note: what it's about, in compliance's words, and what to do about it. */
function NoteRow({ icon: Icon, title, text, children }: NoteRowProps) {
  return (
    <div className="note-row">
      <span className="row-icon">
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-table">
        <span className="font-semibold">{title}</span>
        <span className="text-ink-muted">{text}</span>
      </div>
      {children}
    </div>
  )
}

/** What compliance sent back, in their words, each linking to its section (canvas OnbMoreInfo). */
export function RequestsCard({ application }: { application: Application }) {
  const open = openRequests(application)
  const from = `From ${required(application.reviewer, 'reviewer')}, Ledgerline compliance · ${formatDateTime(required(application.infoRequestedAt, 'request date'))}`

  return (
    <NoteCard
      label="Requests from compliance"
      tone="warning"
      icon={TriangleAlert}
      title={requestsTitle(open.length)}
      caption={from}
      badge={<ToneBadge tone="warning">{open.length} open</ToneBadge>}
    >
      {/* The reviewer's own words, lined up under the title; the console previews them in the client's banner. */}
      {application.infoNote && <p className="-mt-2 ps-16 pe-4 pb-3 text-table">{`“${application.infoNote}”`}</p>}
      <ul>
        {application.requests.map((request) => {
          const { icon, step } = SECTIONS[request.section]

          return (
            <li key={`${request.section}: ${request.message}`} aria-label={SECTION_LABEL[request.section]}>
              <NoteRow icon={icon} title={SECTION_LABEL[request.section]} text={`“${request.message}”`}>
                {!open.includes(request) && <ToneBadge tone="success">Answered</ToneBadge>}
                <Link
                  to="/onboarding/$appId/$step"
                  params={{ appId: application.id, step }}
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                >
                  Go to {SECTION_LABEL[request.section]}
                </Link>
              </NoteRow>
            </li>
          )
        })}
      </ul>
    </NoteCard>
  )
}

/** The final decision and why, with who to ask about it (canvas OnbRejected). */
export function DecisionCard({ application }: { application: Application }) {
  return (
    <NoteCard
      label="Decision from compliance"
      tone="danger"
      icon={CircleX}
      title={`We can’t open an account for ${application.entityName}`}
      caption={`Ledgerline compliance · Decided ${formatDate(required(application.decidedAt, 'decision date'))}`}
      badge={<ToneBadge tone="danger">Final</ToneBadge>}
    >
      <NoteRow icon={FileText} title="Reason" text={required(application.rejectionReason, 'rejection reason')}>
        <a
          href={`mailto:${application.contact.email}`}
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          Contact your onboarding team
        </a>
      </NoteRow>
    </NoteCard>
  )
}
