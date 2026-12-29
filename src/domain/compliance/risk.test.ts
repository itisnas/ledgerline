import { describe, expect, it } from 'vitest'
import type {
  Application,
  Approval,
  EntityKind,
  Industry,
  MonthlyVolume,
  RiskOverride,
  RiskRating,
  Screening,
  ScreeningHit,
  StaffTitle,
} from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { overrideRefusal, ratingOf, riskAssessment, whatResolvingWouldDo, type OverrideRefusal } from './risk'
import { NADIA, OWEN } from '@/test/people'

/** Kappa Logistics, as on the canvas's Risk assessment board. */
const KAPPA: Application = {
  ...submitted(
    newDraft({
      id: 'kappa',
      reference: 'APP-2026-0431',
      entityName: 'Kappa Logistics',
      startedAt: '2026-11-03T10:00:00Z',
    }),
    '2026-12-08T09:00:00Z',
  ),
  kind: 'Private limited company',
  businessProfile: { industry: 'Logistics and transport', countries: ['United Kingdom'], monthlyVolume: '100k–500k' },
}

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

const resolvedAs = (hit: ScreeningHit, verdict: 'False positive' | 'True match'): ScreeningHit => ({
  ...hit,
  resolution: { verdict, note: 'Checked the date of birth.', by: NADIA, at: '2026-12-14T10:00:00Z' },
})

const screening = (...hits: ScreeningHit[]): Screening => ({ ranAt: '2026-12-08T10:00:00Z', hits })

const PEP_MATCH = resolvedAs(PEP_HIT, 'True match')
const PRESS_MATCH = resolvedAs({ ...PEP_HIT, list: 'Adverse media' }, 'True match')

/** A UK business's answers, which with its country's 4 points decide its score before screening. */
const scoring = (kind: EntityKind, industry: Industry, monthlyVolume: MonthlyVolume): Partial<Application> => ({
  kind,
  businessProfile: { industry, countries: ['United Kingdom'], monthlyVolume },
})

const OVERRIDE: RiskOverride = {
  rating: 'Low',
  reason: 'Regulated, and audited each year.',
  by: NADIA,
  at: '2026-12-14T10:00:00Z',
}

describe('riskAssessment', () => {
  it('adds up the five factors, an open PEP hit among them, to a Medium score of 46', () => {
    // Act
    const assessment = riskAssessment(KAPPA, screening(PEP_HIT))

    // Assert
    expect(assessment).toEqual({
      score: 46,
      automatic: 'Medium',
      factors: [
        { name: 'Country risk', value: 'United Kingdom', adds: 4 },
        { name: 'Industry', value: 'Logistics and transport', adds: 8 },
        { name: 'Expected volumes', value: '£100k–500k a month', adds: 12 },
        { name: 'Entity type', value: 'Private limited company', adds: 4 },
        { name: 'Screening', value: '1 open PEP hit', adds: 18 },
      ],
    })
  })

  it('takes the riskiest country the business trades with', () => {
    // Arrange
    const trading: Application = {
      ...KAPPA,
      businessProfile: { ...KAPPA.businessProfile, countries: ['United Kingdom', 'China'] },
    }

    // Act
    const { factors } = riskAssessment(trading, screening())

    // Assert
    expect(factors[0]).toEqual({ name: 'Country risk', value: 'China', adds: 12 })
  })

  it.each([
    ['not run yet', undefined, 'Not run', 0],
    ['without hits', screening(), 'No hits', 0],
    ['with its hit a false positive', screening(resolvedAs(PEP_HIT, 'False positive')), 'No open hits', 0],
    ['with a true PEP match', screening(PEP_MATCH), 'True PEP match', 25],
    [
      'with a true sanctions match',
      screening(resolvedAs({ ...PEP_HIT, list: 'Sanctions' }, 'True match')),
      'True Sanctions match',
      40,
    ],
  ])('scores screening %s', (_case, screened, value, adds) => {
    // Act
    const { factors } = riskAssessment(KAPPA, screened)

    // Assert
    expect(factors[4]).toEqual({ name: 'Screening', value, adds })
  })

  // Each side of the canvas's two boundaries, reached by what the client answered and what screening found.
  const BOUNDARIES: [number, RiskRating, Partial<Application>, Screening][] = [
    [34, 'Low', scoring('Fund or holding company', 'Retail', '100k–500k'), screening()],
    [35, 'Medium', scoring('Private limited company', 'Wholesale trade', 'Under 100k'), screening(PRESS_MATCH)],
    [64, 'Medium', scoring('Fintech (MSB)', 'Wholesale trade', '2m–10m'), screening()],
    [65, 'High', scoring('Fintech (EMI)', 'Wholesale trade', 'Under 100k'), screening(PEP_MATCH)],
  ]

  it.each(BOUNDARIES)('rates a score of %i %s', (score, rating, answers, screened) => {
    // Act
    const assessment = riskAssessment({ ...KAPPA, ...answers }, screened)

    // Assert
    expect(assessment).toMatchObject({ score, automatic: rating })
  })

  it('keeps a lead’s override beside the automatic rating', () => {
    // Act
    const assessment = riskAssessment(KAPPA, screening(PEP_HIT), OVERRIDE)

    // Assert
    expect(assessment.automatic).toBe('Medium')
    expect(ratingOf(assessment)).toBe('Low')
  })
})

describe('whatResolvingWouldDo', () => {
  it('says what the open hit adds, and where closing it as a false positive takes the score', () => {
    // Act
    const sentence = whatResolvingWouldDo(KAPPA, screening(PEP_HIT))

    // Assert
    expect(sentence).toBe(
      'Medium because the open PEP hit adds 18. Resolving it as a false positive brings the score to 28, Low.',
    )
  })

  it('counts only the open hits, not a true match beside them', () => {
    // Arrange
    const sanctionsMatch = resolvedAs({ ...PEP_HIT, id: 'kappa-sanctions', list: 'Sanctions' }, 'True match')

    // Act
    const sentence = whatResolvingWouldDo(KAPPA, screening(sanctionsMatch, PEP_HIT))

    // Assert
    expect(sentence).toBe(
      'High because the open PEP hit adds 18. Resolving it as a false positive brings the score to 68, High.',
    )
  })

  it('says nothing once no hit is open', () => {
    // Act, Assert
    expect(whatResolvingWouldDo(KAPPA, screening(resolvedAs(PEP_HIT, 'False positive')))).toBeUndefined()
  })
})

describe('overrideRefusal', () => {
  const APPROVAL: Approval = {
    by: OWEN,
    title: 'Compliance analyst',
    note: 'All checked.',
    at: '2026-12-15T10:00:00Z',
  }
  const OVERRIDERS: [string, StaffTitle, Application, Approval[], OverrideRefusal | undefined][] = [
    ['a lead', 'Compliance lead', KAPPA, [], undefined],
    ['an analyst', 'Compliance analyst', KAPPA, [], 'not a lead'],
    ['a lead, on a decided case', 'Compliance lead', { ...KAPPA, status: 'Approved' }, [], 'decided'],
    ['a lead, once the case has an approval', 'Compliance lead', KAPPA, [APPROVAL], 'has an approval'],
  ]

  it.each(OVERRIDERS)('lets %s override, or says why not', (_who, title, application, approvals, refusal) => {
    // Act, Assert
    expect(overrideRefusal(title, application, approvals)).toBe(refusal)
  })
})
