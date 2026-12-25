import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Check, ClipboardList, Clock, Mail } from 'lucide-react'
import type { ReactNode } from 'react'
import type { OpenApplication } from '@/domain/onboarding/applications'
import { APPLICATION_SECTIONS, type Application, type ApplicationPerson, type SectionName } from '@/contract'
import { firstName } from '@/domain/names'
import { personName } from '@/domain/onboarding/people'
import { meQuery } from '@/web/api/session'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { initialsOf, plural } from '@/web/lib/format'
import { SECTIONS } from '../section-list'
import { cn } from '@/web/lib/utils'
import { idChecksHeading, personCaption, stagesOf, waitingOnOf, type Stage } from './application-copy'
import { useSendIdCheck } from '../sections/use-people'

type CardProps = { application: OpenApplication }

function firstUnfinishedStep(application: Application) {
  const section = application.sections.find((s) => s.status !== 'Complete') ?? application.sections[0]

  return SECTIONS[section.name].step
}

/** Overview is always there; the main action depends on whose move it is. */
function CardActions({ application }: CardProps) {
  const overview = { to: '/onboarding/$appId', params: { appId: application.id } } as const
  const small = (variant: 'ghost' | 'primary' | 'secondary') => buttonVariants({ variant, size: 'sm' })

  return (
    <>
      <Link {...overview} className={small('ghost')}>
        Open overview
      </Link>
      {application.status === 'More information needed' && (
        <Link {...overview} className={small('primary')}>
          Respond
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
      {application.status === 'Draft' && (
        <Link
          to="/onboarding/$appId/$step"
          params={{ appId: application.id, step: firstUnfinishedStep(application) }}
          className={small('secondary')}
        >
          Continue
        </Link>
      )}
      {(application.status === 'In review' || application.status === 'Submitted') && (
        <Link {...overview} className={small('secondary')}>
          View status
        </Link>
      )}
    </>
  )
}

function CardHeader({ application, headingId }: CardProps & { headingId: string }) {
  const subtitle = [application.reference, application.kind].filter(Boolean).join(' · ')

  return (
    <div className="flex items-center gap-3 border-b border-line px-4.5 py-3.5">
      <ClipboardList aria-hidden="true" className="size-4 text-ink-muted" />
      <div className="flex flex-col gap-px">
        <div className="flex items-center gap-2">
          <h3 id={headingId} className="text-[15px] leading-5 font-semibold">
            {application.entityName}
          </h3>
          <StatusBadge status={application.status} />
        </div>
        <span className="text-caption text-ink-muted">{subtitle}</span>
      </div>
      <span className="flex-1" />
      <CardActions application={application} />
    </div>
  )
}

const DOT: Record<Stage['state'], string> = {
  done: 'grid place-items-center bg-primary-fill text-on-primary',
  current: 'grid place-items-center border-2 border-primary-fill bg-surface',
  next: 'border-[1.5px] border-line bg-surface',
}

/** One step: a dot, a line to the next step (solid behind, dashed ahead), the label and its date. */
function StageStep({ stage, last, warning }: { stage: Stage; last: boolean; warning: boolean }) {
  const current = stage.state === 'current'
  const tone = current && warning ? 'border-warning text-warning' : ''

  return (
    <li aria-current={current ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex items-center">
        <span aria-hidden="true" className={cn('size-5 shrink-0 rounded-full', DOT[stage.state], tone)}>
          {stage.state === 'done' && <Check className="size-3" strokeWidth={2.5} />}
          {current && <span className={cn('size-2 rounded-full bg-primary-fill', warning && 'bg-warning')} />}
        </span>
        {!last && (
          <span
            aria-hidden="true"
            className={cn(
              'mx-1.5 flex-1 border-t-2',
              stage.state === 'done' && 'border-primary-text',
              current && 'border-dashed border-primary-text',
              current && warning && 'border-warning',
              stage.state === 'next' && 'border-line',
            )}
          />
        )}
      </div>
      <span
        className={cn(
          'text-table',
          current ? 'font-semibold' : 'font-medium',
          stage.state === 'next' && 'text-ink-muted',
          current && warning && 'text-warning',
        )}
      >
        {stage.label}
      </span>
      <span className="pe-2 text-caption text-ink-muted">{stage.caption}</span>
    </li>
  )
}

function Progress({ application }: CardProps) {
  const { data: me } = useSuspenseQuery(meQuery())
  // The board shows one letter for "You", as the top bar's avatar does.
  const waiting = waitingOnOf(application, me.name.charAt(0))
  const warning = application.status === 'More information needed'

  return (
    <div className="flex flex-col gap-4 border-e border-line px-4.5 py-4 max-[1359px]:col-span-2 max-[1359px]:border-e-0 max-[1359px]:border-b">
      <ol aria-label="Stages" className="flex items-start">
        {stagesOf(application).map((stage, i, all) => (
          <StageStep key={stage.label} stage={stage} last={i === all.length - 1} warning={warning} />
        ))}
      </ol>
      <div className="mt-auto flex flex-col gap-1.5">
        <span className="text-caption font-medium text-ink-muted">Waiting on</span>
        <div className="flex items-start gap-2.5">
          <Avatar initials={waiting.initials} tone={waiting.tone} className="size-7" />
          <div className="flex flex-col gap-0.5">
            <span className="text-table font-semibold">{waiting.who}</span>
            <span className="text-caption text-ink-muted">{waiting.detail}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Column({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-0.5 px-4.5 py-3.5', className)}>
      <span className="pb-1.5 text-caption font-medium text-ink-muted">{title}</span>
      {children}
    </div>
  )
}

function Row({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 border-t border-line py-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-table font-medium">{title}</span>
        <span className="text-caption text-ink-muted">{detail}</span>
      </div>
      {children}
    </div>
  )
}

type SectionLinkProps = { application: Application; section: SectionName; label: string; ariaLabel?: string }

function SectionLink({ application, section, label, ariaLabel }: SectionLinkProps) {
  return (
    <Link
      to="/onboarding/$appId/$step"
      params={{ appId: application.id, step: SECTIONS[section].step }}
      aria-label={ariaLabel}
      className="link text-table whitespace-nowrap"
    >
      {label}
    </Link>
  )
}

function Requests({ application }: CardProps) {
  return (
    <Column title={`What’s left · ${plural(application.requests.length, 'request')}`} className="border-e border-line">
      {application.requests.map((request) => (
        <Row key={request.section} title={request.section} detail={`“${request.message}”`}>
          <SectionLink application={application} section={request.section} label={`Go to ${request.section}`} />
        </Row>
      ))}
      <p className="border-t border-line pt-2 text-caption text-ink-muted">
        Then resubmit from the overview. Usually reviewed again within 1 working day.
      </p>
    </Column>
  )
}

/** People names whoever still needs adding; every other section has a fixed hint. */
function sectionHint(application: Application, section: SectionName) {
  const notSent = application.people.find((person) => person.idCheck === 'Not sent')
  if (section === 'People' && notSent) return `Add ${personName(notSent)}’s details and send the ID check link.`

  return SECTIONS[section].hint
}

function SectionsLeft({ application }: CardProps) {
  const left = application.sections.filter((section) => section.status !== 'Complete')
  const title = `What’s left · ${left.length} of ${APPLICATION_SECTIONS} sections`

  return (
    <Column title={title} className="border-e border-line">
      {left.map((section) => {
        const action = section.status === 'Not started' ? 'Start' : 'Continue'

        return (
          <Row key={section.name} title={section.name} detail={sectionHint(application, section.name)}>
            <StatusBadge status={section.status} />
            {section.name !== 'Declarations and review' && (
              <SectionLink
                application={application}
                section={section.name}
                label={action}
                ariaLabel={`${action} ${section.name}`}
              />
            )}
          </Row>
        )
      })}
    </Column>
  )
}

function WhatsLeft({ application }: CardProps) {
  if (application.status === 'More information needed') return <Requests application={application} />
  if (application.status === 'Draft') return <SectionsLeft application={application} />

  return (
    <Column title="What’s left" className="border-e border-line">
      <div className="flex flex-col gap-2 border-t border-line py-2.5">
        <span className="text-table font-medium">Nothing for you to do</span>
        <span className="text-caption text-ink-muted">
          All {APPLICATION_SECTIONS} sections are complete. If compliance needs anything, we’ll email you and it appears
          here.
        </span>
      </div>
      <p className="flex items-start gap-2 rounded-lg bg-paper px-3 py-2.5 text-caption text-ink-muted">
        <Clock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        Need a date? Ask {firstName(application.contact.name)}, who can see where the review is up to.
      </p>
    </Column>
  )
}

type PersonProps = { appId: string; person: ApplicationPerson }

function ResendButton({ appId, person }: PersonProps) {
  const { sendLink, sending } = useSendIdCheck(appId, person)

  return (
    <Button
      variant="tertiary"
      size="sm"
      className="h-6"
      aria-label={`Resend ID check link to ${personName(person)}`}
      loading={sending}
      onClick={sendLink}
    >
      Resend
    </Button>
  )
}

function PersonRow({ appId, person }: PersonProps) {
  const name = personName(person)

  return (
    <div className="flex items-center gap-2 border-t border-line py-1.5">
      <Avatar initials={initialsOf(name)} tone={person.isYou ? 'primary' : 'neutral'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-medium">{person.isYou ? `${name} (you)` : name}</span>
        <span className="text-caption text-ink-muted">{personCaption(person)}</span>
      </div>
      {person.idCheck === 'Link sent' && <ResendButton appId={appId} person={person} />}
      <StatusBadge status={person.idCheck} />
    </div>
  )
}

function IdChecks({ application }: CardProps) {
  const { id, people } = application
  const allVerified = people.length > 0 && people.every((person) => person.idCheck === 'Verified')

  return (
    <Column title={idChecksHeading(people)}>
      {people.map((person) => (
        <PersonRow key={person.id} appId={id} person={person} />
      ))}
      {allVerified && (
        <p className="border-t border-line pt-1.5 text-caption text-ink-muted">
          Everyone named in the application has been verified.
        </p>
      )}
      {people.length === 0 && (
        <p className="border-t border-line pt-1.5 text-caption text-ink-muted">
          Add your directors and owners in People.
        </p>
      )}
    </Column>
  )
}

function ContactFooter({ contact }: { contact: Application['contact'] }) {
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
  const needsYou = application.status === 'More information needed'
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
