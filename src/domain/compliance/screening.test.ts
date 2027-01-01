import { describe, expect, it } from 'vitest'
import type { Application, ApplicationPerson, HitResolution, Screening, ScreeningHit } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import {
  blocksApproval,
  clearResults,
  hitRefusal,
  openHits,
  screened,
  screeningSummary,
  withResolution,
  type HitRefusal,
} from './screening'
import { NADIA, OWEN } from '@/test/people'
import type { HeldCase } from './review'

const ANDREW: ApplicationPerson = {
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
  idCheck: 'verified',
}

const SUBMITTED = submitted(
  newDraft({
    id: 'kappa',
    reference: 'APP-2026-0431',
    entityName: 'Kappa Logistics',
    startedAt: '2026-11-03T10:00:00Z',
  }),
  '2026-12-08T09:00:00Z',
)

const KAPPA: Application = {
  ...SUBMITTED,
  status: 'in_review',
  reviewer: 'Nadia Karim',
  companyDetails: { legalName: 'Kappa Logistics Limited' },
  people: [{ ...ANDREW, roles: ['signatory'], id: 'sam', firstName: 'Sam', lastName: 'Okafor' }, ANDREW],
}

const RAN_AT = '2026-12-08T10:00:00Z'

const PEP_HIT: ScreeningHit = {
  id: 'kappa-pep',
  list: 'PEP',
  personId: 'andrew',
  similarity: 82,
  profile: {
    name: 'Andrew K. Mensah',
    born: '1961',
    nationality: 'Ghanaian',
    position: 'Former regional transport official',
  },
}

const FALSE_POSITIVE: HitResolution = {
  verdict: 'False positive',
  note: 'Different date of birth (1961) and nationality. Not our applicant.',
  by: NADIA,
  at: '2026-12-14T10:00:00Z',
}

const TRUE_MATCH: HitResolution = { ...FALSE_POSITIVE, verdict: 'True match', note: 'Same person.' }

const screening = (...hits: ScreeningHit[]): Screening => ({ ranAt: RAN_AT, hits })

describe('screened', () => {
  it('finds one possible PEP match, on the first director (the mock lists)', () => {
    // Act
    const result = screened(KAPPA, RAN_AT)

    // Assert
    expect(result).toEqual(screening(PEP_HIT))
  })

  it('also finds a Sanctions match on anyone the mock sanctions list names, ahead of the PEP match', () => {
    // Arrange
    const graham = {
      ...ANDREW,
      isYou: false,
      id: 'graham',
      firstName: 'Graham',
      lastName: 'Whitlock',
      dateOfBirth: '1980-06-15',
    }

    // Act
    const result = screened({ ...KAPPA, people: [graham] }, RAN_AT)

    // Assert
    expect(result.hits).toMatchObject([
      { list: 'Sanctions', personId: 'graham', profile: { name: 'Graham Whitlock', born: '1980' } },
      { list: 'PEP', personId: 'graham' },
    ])
  })

  it('finds the PEP match on a sole trader’s proprietor', () => {
    // Arrange
    const proprietor: ApplicationPerson = { ...ANDREW, roles: ['proprietor'] }

    // Act
    const result = screened({ ...KAPPA, entityType: { business: 'sole_trader' }, people: [proprietor] }, RAN_AT)

    // Assert
    expect(result.hits.map((hit) => [hit.list, hit.personId])).toEqual([['PEP', 'andrew']])
  })

  it('finds nothing for an application without a director', () => {
    // Act
    const result = screened({ ...KAPPA, people: [] }, RAN_AT)

    // Assert
    expect(result).toEqual(screening())
  })
})

describe('clearResults', () => {
  it('names who each list cleared: everyone it has no hit on, the company too', () => {
    // Act
    const results = clearResults(KAPPA, screening(PEP_HIT))

    // Assert
    expect(results).toEqual([
      { list: 'Sanctions', subjects: ['Sam Okafor', 'Andrew Mensah', 'Kappa Logistics Limited'] },
      { list: 'Adverse media', subjects: ['Sam Okafor', 'Andrew Mensah', 'Kappa Logistics Limited'] },
      { list: 'PEP', subjects: ['Sam Okafor', 'Kappa Logistics Limited'] },
    ])
  })
})

describe('withResolution', () => {
  it('closes the one hit', () => {
    // Act
    const result = withResolution(screening(PEP_HIT, { ...PEP_HIT, id: 'other' }), 'kappa-pep', FALSE_POSITIVE)

    // Assert
    expect(result.hits).toEqual([
      { ...PEP_HIT, resolution: FALSE_POSITIVE },
      { ...PEP_HIT, id: 'other' },
    ])
  })
})

describe('openHits and blocksApproval', () => {
  it('counts the hits nobody has resolved', () => {
    // Act
    const open = openHits(screening(PEP_HIT, { ...PEP_HIT, id: 'done', resolution: FALSE_POSITIVE }))

    // Assert
    expect(open).toEqual([PEP_HIT])
  })

  const BLOCKERS: [string, ScreeningHit, boolean][] = [
    ['an open sanctions hit', { ...PEP_HIT, list: 'Sanctions' }, false],
    ['a true PEP match', { ...PEP_HIT, resolution: TRUE_MATCH }, false],
    ['a true sanctions match', { ...PEP_HIT, list: 'Sanctions', resolution: TRUE_MATCH }, true],
  ]

  it.each(BLOCKERS)('blocks approval for %s: %s', (_hit, hit, blocks) => {
    // Act
    const blocked = blocksApproval(screening(hit))

    // Assert
    expect(blocked).toBe(blocks)
  })
})

describe('screeningSummary', () => {
  it.each([
    ['not run', undefined, 'Not run'],
    ['without hits', screening(), 'Clear'],
    ['with an open hit', screening(PEP_HIT), '1 open'],
    ['with its hits resolved', screening({ ...PEP_HIT, resolution: FALSE_POSITIVE }), 'Resolved'],
    ['with a true match', screening({ ...PEP_HIT, resolution: TRUE_MATCH }), 'True match'],
  ])('reads %s as %s', (_case, result, summary) => {
    // Act
    const read = screeningSummary(result)

    // Assert
    expect(read).toBe(summary)
  })
})

describe('hitRefusal', () => {
  const HELD: HeldCase = { status: 'in_review', reviewer: NADIA }
  const REFUSALS: [string, HeldCase, string, ScreeningHit, HitRefusal | undefined][] = [
    ['she holds the case', HELD, NADIA.id, PEP_HIT, undefined],
    ['someone else holds it', HELD, OWEN.id, PEP_HIT, 'not yours'],
    ['it is decided', { ...HELD, status: 'approved' }, NADIA.id, PEP_HIT, 'decided'],
    ['the hit is resolved', HELD, NADIA.id, { ...PEP_HIT, resolution: FALSE_POSITIVE }, 'resolved'],
  ]

  it.each(REFUSALS)('when %s, answers %s', (_case, held, userId, hit, refusal) => {
    // Act
    const answer = hitRefusal(held, userId, hit)

    // Assert
    expect(answer).toBe(refusal)
  })
})
