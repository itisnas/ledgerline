import { Link } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import {
  SECTION,
  APPLICATION_STATUS,
  ID_CHECK_STATUS,
  SECTION_STATUS,
  APPLICATION_SECTIONS,
  type ApplicationSummary,
  type SectionName,
} from '@/contract'
import { firstName } from '@/domain/names'
import { personName } from '@/domain/onboarding/people'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { StatusBadge } from '@/web/components/badges'
import { plural } from '@/web/lib/format'
import { SECTIONS } from '../section-list'
import type { CardProps } from './card-columns'
import { STATUS_LABEL } from '@/web/lib/status'
import { Column, Row } from './card-columns'

interface SectionLinkProps {
  application: ApplicationSummary
  section: SectionName
  label: string
  ariaLabel?: string
}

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
        <Row key={request.section} title={SECTION_LABEL[request.section]} detail={`“${request.message}”`}>
          <SectionLink
            application={application}
            section={request.section}
            label={`Go to ${SECTION_LABEL[request.section]}`}
          />
        </Row>
      ))}
      <p className="border-t border-line pt-2 text-caption text-ink-muted">
        Then resubmit from the overview. Usually reviewed again within 1 working day.
      </p>
    </Column>
  )
}

/** People names whoever still needs adding; every other section has a fixed hint. */
function sectionHint(application: ApplicationSummary, section: SectionName) {
  const notSent = application.people.find((person) => person.idCheck === ID_CHECK_STATUS.not_sent)
  if (section === SECTION.people && notSent) return `Add ${personName(notSent)}’s details and send the ID check link.`

  return SECTIONS[section].hint
}

function SectionsLeft({ application }: CardProps) {
  const left = application.sections.filter((section) => section.status !== SECTION_STATUS.complete)
  const title = `What’s left · ${left.length} of ${APPLICATION_SECTIONS} sections`

  return (
    <Column title={title} className="border-e border-line">
      {left.map((section) => {
        const action = section.status === SECTION_STATUS.not_started ? 'Start' : 'Continue'

        return (
          <Row key={section.name} title={SECTION_LABEL[section.name]} detail={sectionHint(application, section.name)}>
            <StatusBadge status={STATUS_LABEL[section.status]} />
            {section.name !== SECTION.declarations && (
              <SectionLink
                application={application}
                section={section.name}
                label={action}
                ariaLabel={`${action} ${SECTION_LABEL[section.name]}`}
              />
            )}
          </Row>
        )
      })}
    </Column>
  )
}

export function WhatsLeft({ application }: CardProps) {
  if (application.status === APPLICATION_STATUS.more_information_needed) return <Requests application={application} />
  if (application.status === APPLICATION_STATUS.draft) return <SectionsLeft application={application} />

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
