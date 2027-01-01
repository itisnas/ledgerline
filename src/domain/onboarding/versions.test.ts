import { describe, expect, it } from 'vitest'
import type { Application, PersonDetails } from '@/contract'
import { newDraft } from './applications'
import { newPerson } from './id-checks'
import { overwritesPerson, overwritesSection, versionOf, withNewVersions } from './versions'

const BEN: PersonDetails = {
  roles: ['signatory'],
  firstName: 'Ben',
  lastName: 'Adeyemi',
  dateOfBirth: '1990-01-19',
  nationality: 'GB',
  email: 'ben@example.com',
  mobileCode: '+44',
  mobileNumber: '7700 900744',
  homeAddress: '3 Canal Street, Manchester M1 3HE',
}

const LICENCE = { name: 'licence.pdf', size: 2048, uploadedAt: '2026-12-15T10:00:00Z' }

/** A Draft with Ben on it and a licence uploaded: everything at its first version. */
const DRAFT: Application = {
  ...newDraft({
    id: 'ent_omega',
    reference: 'APP-2026-0500',
    entityName: 'Omega Foods',
    startedAt: '2026-12-15T10:00:00Z',
  }),
  people: [newPerson('ben', BEN)],
  documents: { regulatoryLicence: LICENCE },
}

describe('withNewVersions', () => {
  it('moves up only the section whose answers changed', () => {
    // Act
    const saved = withNewVersions(DRAFT, { ...DRAFT, businessProfile: { industry: 'retail' } })

    // Assert
    expect(versionOf(saved, 'business_profile')).toBe(2)
    expect(versionOf(saved, 'documents')).toBe(1)
  })

  it('moves up every section a save changed, such as documents that no longer apply', () => {
    // Act
    const saved = withNewVersions(DRAFT, { ...DRAFT, entityType: { business: 'sole_trader' }, documents: {} })

    // Assert
    expect(versionOf(saved, 'entity_type')).toBe(2)
    expect(versionOf(saved, 'documents')).toBe(2)
  })

  it('moves up a person with new details, and not one whose ID check moved on', () => {
    // Arrange
    const [ben] = DRAFT.people

    // Act
    const moved = withNewVersions(DRAFT, { ...DRAFT, people: [{ ...ben, homeAddress: '2 New Road, Leeds' }] })
    const checked = withNewVersions(DRAFT, { ...DRAFT, people: [{ ...ben, idCheck: 'link_sent' }] })

    // Assert
    expect(moved.people[0].version).toBe(2)
    expect(checked.people[0].version).toBe(1)
    expect(versionOf(checked, 'people')).toBe(1)
  })
})

describe('a save that hasn’t seen the newest version', () => {
  const newest = withNewVersions(DRAFT, { ...DRAFT, businessProfile: { industry: 'retail' } })

  it.each([
    ['seen, with other answers', 2, 'manufacturing', false],
    ['not seen, with other answers', 1, 'manufacturing', true],
    ['not seen, with the answers already stored', 1, 'retail', false],
  ] as const)('%s', (_case, seen, industry, overwrites) => {
    // Act
    const saved = { ...newest, businessProfile: { industry } }

    // Assert
    expect(overwritesSection('business_profile', { seen, before: newest, after: saved })).toBe(overwrites)
  })

  it('would overwrite a person with other details, or remove them, but not with the same ones', () => {
    // Arrange
    const ben = { ...newPerson('ben', BEN), version: 2 }

    // Act
    const overwrites = [{ ...ben, lastName: 'Cole' }, undefined, { ...ben }].map((after) =>
      overwritesPerson({ seen: 1, before: ben, after }),
    )

    // Assert
    expect(overwrites).toEqual([true, true, false])
  })
})
