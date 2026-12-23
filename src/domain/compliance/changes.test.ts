import { describe, expect, it } from 'vitest'
import type { Application, ApplicationPerson, FieldCheck, UploadedDocument } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { changedFields, withoutChecksOn } from './changes'

const PRIYA: ApplicationPerson = {
  id: 'priya',
  isYou: true,
  roles: ['Director'],
  firstName: 'Priya',
  lastName: 'Shah',
  dateOfBirth: '1984-06-02',
  email: 'priya@rhoanalytics.io',
  mobileCode: '+44',
  mobileNumber: '7700 900311',
  homeAddress: '2 Mill Lane, Leeds',
  idCheck: 'Verified',
}

const PROOF: UploadedDocument = { name: 'utility-bill.pdf', size: 389_000, uploadedAt: '2026-11-18T10:00:00Z' }

/** Rho Analytics as its reviewer last saw it. */
const BEFORE: Application = {
  ...submitted(
    newDraft({ id: 'rho', reference: 'APP-2026-0438', entityName: 'Rho Analytics', startedAt: '2026-11-24T10:00:00Z' }),
    '2026-12-10T10:00:00Z',
  ),
  kind: 'Private limited company',
  businessProfile: { industry: 'Technology and software', monthlyVolume: '100k–500k', countries: ['United Kingdom'] },
  people: [PRIYA],
  documents: { proofOfAddress: PROOF },
}

describe('changedFields', () => {
  it('finds nothing when the client changed nothing', () => {
    // Arrange
    const saved: Application = { ...BEFORE, savedAt: '2026-12-14T16:20:00Z' }

    // Act
    const changes = changedFields(BEFORE, saved)

    // Assert
    expect(changes).toEqual([])
  })

  it('finds an answer the client changed, by section and field', () => {
    // Arrange
    const after: Application = { ...BEFORE, businessProfile: { ...BEFORE.businessProfile, monthlyVolume: '500k–2m' } }

    // Act
    const changes = changedFields(BEFORE, after)

    // Assert
    expect(changes).toEqual([{ section: 'Business profile', field: 'monthlyVolume' }])
  })

  it('finds a person’s changed detail, and a document uploaded again', () => {
    // Arrange
    const after: Application = {
      ...BEFORE,
      people: [{ ...PRIYA, dateOfBirth: '1984-06-12' }],
      documents: { proofOfAddress: { ...PROOF, name: 'council-tax.pdf', uploadedAt: '2026-12-14T16:00:00Z' } },
    }

    // Act
    const changes = changedFields(BEFORE, after)

    // Assert
    expect(changes).toEqual([
      { section: 'People', field: 'priya.dateOfBirth' },
      { section: 'Documents', field: 'proofOfAddress' },
    ])
  })
})

describe('withoutChecksOn', () => {
  it('drops the checks on changed fields, so they are reviewed again, and keeps every other', () => {
    // Arrange
    const volume: FieldCheck = { section: 'Business profile', field: 'monthlyVolume', verdict: 'Verified' }
    const industry: FieldCheck = { section: 'Business profile', field: 'industry', verdict: 'Verified' }

    // Act
    const checks = withoutChecksOn([volume, industry], [{ section: 'Business profile', field: 'monthlyVolume' }])

    // Assert
    expect(checks).toEqual([industry])
  })
})
