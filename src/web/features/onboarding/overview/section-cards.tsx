import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import type { Application, ApplicationSection } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { buttonVariants } from '@/web/components/button-variants'
import { SECTIONS } from '../section-list'
import { isEditable, openRequests } from '@/domain/onboarding/applications'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { STATUS_LABEL } from '@/web/lib/status'
import { SECTION_ACTION, VIEW_ACTION } from '../overview-copy'

/** What compliance asked of the section, while it's still open. */
const requestFor = (application: Application, section: ApplicationSection) =>
  openRequests(application).find((request) => request.section === section.name)?.message

interface SectionLinkProps {
  appId: string
  section: ApplicationSection
  step: string
  viewOnly: boolean
}

/** What to do with the section: by its status, or only view it once the application is with compliance. */
function SectionLink({ appId, section, step, viewOnly }: SectionLinkProps) {
  const { label, primary } = viewOnly ? VIEW_ACTION : SECTION_ACTION[section.status]

  return (
    <Link
      to="/onboarding/$appId/$step"
      params={{ appId, step }}
      aria-label={`${label} ${SECTION_LABEL[section.name]}`}
      className={buttonVariants({ variant: primary ? 'primary' : 'secondary', size: 'sm' })}
    >
      {label}
    </Link>
  )
}

interface SectionCardProps {
  appId: string
  section: ApplicationSection
  number: number
  viewOnly: boolean
  request: string | undefined
}

function SectionCard({ appId, section, number, viewOnly, request }: SectionCardProps) {
  const { icon: Icon, step, description } = SECTIONS[section.name]
  const headingId = useId()

  return (
    <article aria-labelledby={headingId} className="card flex items-start gap-3.5 p-4">
      <span className="icon-tile bg-primary-tint text-primary-text">
        <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-caption text-ink-muted">Section {number}</span>
        <h3 id={headingId} className="text-card-title font-semibold">
          {SECTION_LABEL[section.name]}
        </h3>
        <p className="text-table text-ink-muted">{description}</p>
        {request && (
          <p className="mt-1.5 flex items-center gap-2 text-table">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-warning" />
            {request}
          </p>
        )}
        <div className="mt-2.5 flex items-center justify-between">
          <StatusBadge status={STATUS_LABEL[section.status]} />
          <SectionLink appId={appId} section={section} step={step} viewOnly={viewOnly} />
        </div>
      </div>
    </article>
  )
}

/** Every section as a card, two to a row, in order. Sections can be done in any order. */
export function SectionCards({ application }: { application: Application }) {
  return (
    <section aria-label="Sections" className="grid grid-cols-2 gap-3">
      {application.sections.map((section, i) => (
        <SectionCard
          key={section.name}
          appId={application.id}
          section={section}
          number={i + 1}
          viewOnly={!isEditable(application)}
          request={requestFor(application, section)}
        />
      ))}
    </section>
  )
}
