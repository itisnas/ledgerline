import { useId, type ReactNode } from 'react'
import type { ApplicationPerson, CaseFile, IdentityDocument } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { personName } from '@/domain/onboarding/people'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { IDENTITY_DOCUMENT_LABEL } from '@/web/lib/answer-labels'
import { formatFullDate, initialsOf } from '@/web/lib/format'
import { STATUS_LABEL } from '@/web/lib/status'
import { ID_CHECK_RESULT, livenessScore, titlesOf } from '../case-copy'

/** "Director · born 22/03/1979 · United Kingdom": the seeds hold a country, not a nationality. */
function personLine(person: ApplicationPerson) {
  const born = person.dateOfBirth ? [`born ${formatFullDate(person.dateOfBirth)}`] : []
  const nationality = person.nationality ? [COUNTRIES[person.nationality].name] : []

  return [...titlesOf(person), ...born, ...nationality].join(' · ')
}

function Finding({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

interface IdResultProps {
  person: ApplicationPerson
  document: IdentityDocument | undefined
}

/**
 * One person's ID check: its result, the liveness score and document expiry once it has them, and the document shown
 * where it is known: the applicant's own, from Section 5. Others verify by link (canvas CmpPeople).
 */
function IdResult({ person, document }: IdResultProps) {
  const nameId = useId()
  const name = personName(person)

  return (
    <li aria-labelledby={nameId} className="flex flex-col gap-2.5 rounded-xl border border-line p-4">
      <div className="flex items-center gap-2.5">
        <Avatar initials={initialsOf(name).charAt(0)} tone="primary" />
        <span className="flex flex-col">
          <span id={nameId} className="text-table font-semibold">
            {name}
          </span>
          <span className="text-caption text-ink-muted">{personLine(person)}</span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-table">
        <Finding label="ID document">
          <StatusBadge status={STATUS_LABEL[person.idCheck]} label={ID_CHECK_RESULT[person.idCheck]} />
        </Finding>
        {person.liveness !== undefined && (
          <Finding label="Liveness">
            <span className="tabular-nums">{livenessScore(person.liveness)}</span>
          </Finding>
        )}
        {document && <Finding label="Document">{IDENTITY_DOCUMENT_LABEL[document]}</Finding>}
        {person.documentExpiresOn && (
          <Finding label="Expires">
            <span className="tabular-nums">{formatFullDate(person.documentExpiresOn)}</span>
          </Finding>
        )}
      </dl>
    </li>
  )
}

export function IdResults({ file }: { file: CaseFile }) {
  const { people, identity } = file.application

  return (
    <ul className="flex flex-col gap-3 p-4">
      {people.map((person) => (
        <IdResult key={person.id} person={person} document={person.isYou ? identity.document : undefined} />
      ))}
    </ul>
  )
}
