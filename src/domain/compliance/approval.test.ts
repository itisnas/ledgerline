import { describe, expect, it } from 'vitest'
import { SectionName, type Application, type FieldCheck, type Screening, type ScreeningHit } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { reviewFields } from './review'
import { approvalGaps } from './approval'

const CASE: Application = {
  ...submitted(
    newDraft({
      id: 'kappa',
      reference: 'APP-2026-0431',
      entityName: 'Kappa Logistics',
      startedAt: '2026-11-03T10:00:00Z',
    }),
    '2026-12-08T09:00:00Z',
  ),
  status: 'In review',
  reviewer: 'Nadia Karim',
  kind: 'Private limited company',
  people: [
    {
      id: 'andrew',
      isYou: true,
      roles: ['Director'],
      firstName: 'Andrew',
      lastName: 'Mensah',
      dateOfBirth: '1979-03-22',
      email: 'andrew@acmecorp.co.uk',
      mobileCode: '+44',
      mobileNumber: '7700 900482',
      homeAddress: '1 High Street, Manchester',
      idCheck: 'Verified',
    },
  ],
}

const HIT: ScreeningHit = {
  id: 'kappa-pep',
  list: 'PEP',
  personId: 'andrew',
  similarity: 82,
  profile: { name: 'Andrew K. Mensah', born: '1961', nationality: 'Ghanaian', position: 'Official' },
}

const TRUE_SANCTIONS: ScreeningHit = {
  ...HIT,
  list: 'Sanctions',
  resolution: { verdict: 'True match', note: 'Same person.', by: 'Nadia Karim', at: '2026-12-14T10:00:00Z' },
}

const screening = (...hits: ScreeningHit[]): Screening => ({ ranAt: '2026-12-08T10:00:00Z', hits })

const everyFieldVerified = (application: Application): FieldCheck[] =>
  SectionName.options.flatMap((section) =>
    reviewFields(application, section).map((field) => ({ section, field, verdict: 'Verified' })),
  )

describe('approvalGaps', () => {
  it('counts the sections not yet verified and the hits still open', () => {
    // Act
    const gaps = approvalGaps(CASE, [], screening(HIT))

    // Assert
    expect(gaps).toEqual({ sections: 7, hits: 1, sanctionsMatch: false })
  })

  it('finds nothing in the way once every section is verified and every hit resolved', () => {
    // Act
    const gaps = approvalGaps(CASE, everyFieldVerified(CASE), screening())

    // Assert
    expect(gaps).toEqual({ sections: 0, hits: 0, sanctionsMatch: false })
  })

  it('notes a true sanctions match, which blocks approval', () => {
    // Act
    const gaps = approvalGaps(CASE, everyFieldVerified(CASE), screening(TRUE_SANCTIONS))

    // Assert
    expect(gaps.sanctionsMatch).toBe(true)
  })
})
