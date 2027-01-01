import type { ApplicationPerson, CaseFile, ScreeningHit, ScreeningList } from '@/contract'
import { SCREENING_LIST_LABEL } from '@/domain/compliance/labels'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { formatFullDate } from '@/web/lib/format'
import { titlesOf } from '../case-copy'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

/** How the caption names the list the entry is on (canvas CmpScreening). */
export const LIST_NAME: Record<ScreeningList, string> = {
  sanctions: 'sanctions list',
  adverse_media: 'adverse media',
  pep: 'politically exposed persons list',
}

export function personOf(file: CaseFile, hit: ScreeningHit) {
  const person = file.application.people.find((candidate) => candidate.id === hit.personId)
  if (!person) throw new Error(`${hit.id} names someone who isn’t on the application`)

  return person
}

export const matchTitle = (hit: ScreeningHit) =>
  `Possible ${SCREENING_LIST_LABEL[hit.list]} match: ${hit.similarity}% name similarity`

type Comparison = { label: string; applicant: string; matched: string; same: boolean }

const nationalityOf = (person: ApplicationPerson) =>
  person.nationality ? COUNTRIES[person.nationality].nationality : 'Not given'

/** The applicant beside the list entry, field by field; the name is what made it a possible match. */
export function comparisons(file: CaseFile, hit: ScreeningHit, person: ApplicationPerson): Comparison[] {
  const { profile } = hit
  const position = `${titlesOf(person)[0] ?? PERSON_ROLE_LABEL.signatory}, ${file.application.entityName}`

  return [
    {
      label: 'Date of birth',
      applicant: person.dateOfBirth ? formatFullDate(person.dateOfBirth) : 'Not given',
      matched: profile.born,
      same: person.dateOfBirth.startsWith(profile.born),
    },
    {
      label: 'Nationality',
      applicant: nationalityOf(person),
      matched: profile.nationality,
      same: nationalityOf(person) === profile.nationality,
    },
    { label: 'Position', applicant: position, matched: profile.position, same: position === profile.position },
  ]
}
