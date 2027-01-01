import { describe, expect, it } from 'vitest'
import type { Application, ApplicationPerson, FieldCheck } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import {
  checksRefusal,
  reviewFields,
  sectionReview,
  undoChecks,
  unknownFields,
  withChecks,
  type HeldCase,
  type Refusal,
} from './review'
import { NADIA, OWEN } from '@/test/people'

const NAME: FieldCheck = { section: 'Company details', field: 'legalName', verdict: 'Verified' }
const NUMBER: FieldCheck = { section: 'Company details', field: 'companyNumber', verdict: 'Verified' }
const ADDRESS_FLAG: FieldCheck = {
  section: 'Company details',
  field: 'registeredAddress',
  verdict: 'Flagged',
  message: 'Please confirm your registered address.',
}

const ADDRESS_VERIFIED: FieldCheck = { section: 'Company details', field: 'registeredAddress', verdict: 'Verified' }
const ELSEWHERE_FLAG: FieldCheck = { ...ADDRESS_FLAG, section: 'Documents' }

const SUBMITTED = submitted(
  newDraft({
    id: 'kappa',
    reference: 'APP-2026-0431',
    entityName: 'Kappa Logistics',
    startedAt: '2026-11-03T10:00:00Z',
  }),
  '2026-12-08T09:00:00Z',
)
const PERSON: ApplicationPerson = {
  id: 'andrew',
  version: 1,
  isYou: true,
  roles: ['director'],
  firstName: 'Andrew',
  lastName: 'Mensah',
  dateOfBirth: '1979-03-22',
  email: 'andrew@acmecorp.co.uk',
  mobileCode: '+44',
  mobileNumber: '7700 900482',
  homeAddress: '1 High Street, Manchester',
  idCheck: 'Verified',
}

const NADIAS: HeldCase = { status: 'In review', reviewer: NADIA }

const REFUSALS: [string, string, Refusal | undefined, HeldCase][] = [
  [NADIA.id, 'she holds', undefined, NADIAS],
  [OWEN.id, 'Nadia holds', 'not yours', NADIAS],
  [NADIA.id, 'nobody has claimed', 'not yours', { status: 'Submitted' }],
  [NADIA.id, 'that is decided', 'decided', { ...NADIAS, status: 'Approved' }],
]

const verifiedAll = (fields: string[]): FieldCheck[] =>
  fields.map((field) => ({ section: 'Company details', field, verdict: 'Verified' }))

const COMPANY_FIELDS = reviewFields(SUBMITTED, 'Company details')

describe('a section’s review state', () => {
  it('is Not reviewed until every field is checked', () => {
    // Arrange
    const checks = [NAME, NUMBER]

    // Act
    const state = sectionReview(SUBMITTED, 'Company details', checks)

    // Assert
    expect(state).toBe('Not reviewed')
  })

  it('is Verified once every field is verified', () => {
    // Arrange
    const checks = verifiedAll(COMPANY_FIELDS)

    // Act
    const state = sectionReview(SUBMITTED, 'Company details', checks)

    // Assert
    expect(state).toBe('Verified')
  })

  it('needs information as soon as one field is flagged', () => {
    // Arrange
    const checks = [ADDRESS_FLAG]

    // Act
    const state = sectionReview(SUBMITTED, 'Company details', checks)

    // Assert
    expect(state).toBe('Needs information')
  })

  it('ignores checks on another section’s fields', () => {
    // Arrange
    const checks = [ELSEWHERE_FLAG]

    // Act
    const state = sectionReview(SUBMITTED, 'Company details', checks)

    // Assert
    expect(state).toBe('Not reviewed')
  })

  it('is Not reviewed for a section with nothing in it, so it never counts toward approval', () => {
    // Arrange
    const nobody: Application = { ...SUBMITTED, people: [] }

    // Act
    const state = sectionReview(nobody, 'People', [])

    // Assert
    expect(state).toBe('Not reviewed')
  })
})

describe('fields a check can name', () => {
  it('are the section’s own: any other is named back', () => {
    // Arrange
    const checks: FieldCheck[] = [NAME, { section: 'Company details', field: 'favouriteColour', verdict: 'Verified' }]

    // Act
    const unknown = unknownFields(SUBMITTED, checks)

    // Assert
    expect(unknown).toEqual(['favouriteColour'])
  })
})

describe('checking fields', () => {
  it('replaces a field’s earlier check with the new one', () => {
    // Arrange
    const earlier = [NAME, ADDRESS_FLAG]

    // Act
    const checks = withChecks(earlier, [ADDRESS_VERIFIED])

    // Assert
    expect(checks).toEqual([NAME, ADDRESS_VERIFIED])
  })

  it('takes back refused changes only: each field as it was before, and every other check kept', async () => {
    // Arrange
    const before = [NAME, ADDRESS_FLAG]
    const shown = [NAME, NUMBER, ADDRESS_VERIFIED]

    // Act
    const checks = undoChecks(shown, [ADDRESS_VERIFIED], before)

    // Assert
    expect(checks).toEqual([NAME, NUMBER, ADDRESS_FLAG])
  })

  it('takes back a refused change to a field that had no check, leaving it unchecked', async () => {
    // Arrange
    const shown = [NAME, NUMBER]

    // Act
    const checks = undoChecks(shown, [NUMBER], [NAME])

    // Assert
    expect(checks).toEqual([NAME])
  })

  it.each(REFUSALS)('%s checking a case %s: %s', (who, _state, refusal, application) => {
    // Arrange
    // Act
    const result = checksRefusal(application, who)

    // Assert
    expect(result).toBe(refusal)
  })
})

describe('the fields a reviewer checks', () => {
  it('are the company’s registered and trading details', () => {
    // Arrange
    // Act
    const fields = reviewFields(SUBMITTED, 'Company details')

    // Assert
    expect(fields).toEqual([
      'country',
      'legalName',
      'companyNumber',
      'incorporatedOn',
      'sicCode',
      'registeredAddress',
      'tradingName',
      'tradingAddress',
      'website',
      'phone',
    ])
  })

  it('are five for each person', () => {
    // Arrange
    const application: Application = {
      ...SUBMITTED,
      people: [
        { ...PERSON, id: 'andrew' },
        { ...PERSON, id: 'daniel' },
      ],
    }

    // Act
    const fields = reviewFields(application, 'People')

    // Assert
    expect(fields).toEqual([
      'andrew.details',
      'andrew.dateOfBirth',
      'andrew.nationality',
      'andrew.homeAddress',
      'andrew.idCheck',
      'daniel.details',
      'daniel.dateOfBirth',
      'daniel.nationality',
      'daniel.homeAddress',
      'daniel.idCheck',
    ])
  })

  it('are the documents the entity type needs', () => {
    // Arrange
    const application: Application = { ...SUBMITTED, kind: 'private_limited_company' }

    // Act
    const fields = reviewFields(application, 'Documents')

    // Assert
    expect(fields).toEqual(['incorporation', 'proofOfAddress', 'ownershipChart', 'bankStatement'])
  })
})
