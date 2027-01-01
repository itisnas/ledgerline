import { Link } from '@tanstack/react-router'
import { useId, type ReactNode } from 'react'
import {
  ID_CHECK_STATUS,
  type Application,
  type ApplicationSection,
  type Identity,
  type IdentityCheck,
  type SectionName,
} from '@/contract'
import { isEditable } from '@/domain/onboarding/applications'
import { documentChecklist } from '@/domain/onboarding/documents'
import { ownershipTotal, personName } from '@/domain/onboarding/people'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { StatusBadge } from '@/web/components/badges'
import { formatDate } from '@/web/lib/format'
import { SECTIONS, sectionNumber } from '../section-list'
import { STATUS_LABEL } from '@/web/lib/status'
import {
  ENTITY_KIND_LABEL,
  IDENTITY_DOCUMENT_LABEL,
  INDUSTRY_LABEL,
  MONTHLY_VOLUME_LABEL,
} from '@/web/lib/answer-labels'

type Fact = { label: string; value: ReactNode }

const NOT_YET = 'Not answered yet'

/** "Driving licence and selfie", or as much as has been given. */
function documentOf({ document, selfieAt }: Identity) {
  if (!document) return NOT_YET
  const label = IDENTITY_DOCUMENT_LABEL[document]
  if (!selfieAt) return label

  return `${label} and selfie`
}

const IDENTITY_CHECK_LABEL: Record<IdentityCheck, string> = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  verified: 'Verified',
  failed: 'Failed',
}

function identityFacts({ people, identity }: Application): Fact[] {
  const you = people.find((person) => person.isYou)

  return [
    { label: you ? `${personName(you)} (you)` : 'You', value: IDENTITY_CHECK_LABEL[identity.check] },
    { label: 'Document', value: documentOf(identity) },
  ]
}

function documentFacts({ documents, kind }: Application): Fact[] {
  const checklist = documentChecklist(kind)
  const uploaded = checklist.filter((field) => documents[field]).length

  return [
    { label: 'Uploaded', value: `${uploaded} of ${checklist.length} required` },
    {
      label: 'Proof of address',
      value: documents.proofOfAddress ? `uploaded ${formatDate(documents.proofOfAddress.uploadedAt)}` : 'Not uploaded',
    },
  ]
}

/** What each section's card shows (canvas OnbS7Review). The review is the page itself, so it has no card. */
const FACTS: Record<SectionName, ((application: Application) => Fact[]) | null> = {
  entity_type: ({ kind }) => [{ label: 'Type', value: kind ? ENTITY_KIND_LABEL[kind] : NOT_YET }],
  company_details: ({ companyDetails }) => [
    { label: 'Legal name', value: companyDetails.legalName ?? NOT_YET },
    {
      label: 'Company number',
      value: companyDetails.companyNumber ? <span className="font-mono">{companyDetails.companyNumber}</span> : NOT_YET,
    },
  ],
  business_profile: ({ businessProfile }) => [
    { label: 'Industry', value: businessProfile.industry ? INDUSTRY_LABEL[businessProfile.industry] : NOT_YET },
    {
      label: 'Monthly volume',
      value: businessProfile.monthlyVolume ? `${MONTHLY_VOLUME_LABEL[businessProfile.monthlyVolume]} GBP` : NOT_YET,
    },
  ],
  people: ({ people }) => [
    { label: 'People', value: `${people.length} · ownership ${ownershipTotal(people)}%` },
    {
      label: 'ID checks',
      value: `${people.filter((person) => person.idCheck === ID_CHECK_STATUS.verified).length} of ${people.length} verified`,
    },
  ],
  identity: identityFacts,
  documents: documentFacts,
  declarations: null,
}

interface SummaryCardProps {
  appId: string
  section: ApplicationSection
  facts: Fact[]
  action: 'Edit' | 'View'
}

function SummaryCard({ appId, section, facts, action }: SummaryCardProps) {
  const headingId = useId()

  return (
    <article aria-labelledby={headingId} className="card flex flex-col gap-2 px-4 py-3.5">
      <div className="flex items-center gap-2">
        <span className="text-caption text-ink-muted">{sectionNumber(section.name)}</span>
        <h2 id={headingId} className="text-card-title font-semibold">
          {SECTION_LABEL[section.name]}
        </h2>
        <span className="flex-1" />
        <StatusBadge status={STATUS_LABEL[section.status]} />
        <Link
          to="/onboarding/$appId/$step"
          params={{ appId, step: SECTIONS[section.name].step }}
          aria-label={`${action} ${SECTION_LABEL[section.name]}`}
          className="link ms-2 text-table font-medium"
        >
          {action}
        </Link>
      </div>
      <dl className="flex flex-col gap-2 text-table">
        {facts.map((fact) => (
          <div key={fact.label} className="flex justify-between gap-3">
            <dt className="text-ink-muted">{fact.label}</dt>
            <dd className="text-end">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

/** A card per section, in order, two to a row: its key answers, its status and a link to change or view it. */
export function ReviewSummary({ application }: { application: Application }) {
  const action = isEditable(application) ? 'Edit' : 'View'

  return (
    <div className="grid grid-cols-2 gap-3">
      {application.sections.map((section) => {
        const facts = FACTS[section.name]
        if (!facts) return null

        return (
          <SummaryCard
            key={section.name}
            appId={application.id}
            section={section}
            facts={facts(application)}
            action={action}
          />
        )
      })}
    </div>
  )
}
