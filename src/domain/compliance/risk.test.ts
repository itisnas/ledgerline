import { describe, expect, it } from 'vitest'
import type {
  HitVerdict,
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
import {
  overrideRefusal,
  ratingOf,
  riskAssessment,
  whatResolvingWouldDo,
  type OverrideRefusal,
  screeningFinding,
} from './risk'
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
  kind: 'private_limited_company',
  businessProfile: { industry: 'logistics_and_transport', countries: ['GB'], monthlyVolume: '100k_to_500k' },
}

const PEP_HIT: ScreeningHit = {
  id: 'kappa-pep',
  list: 'pep',
  personId: 'andrew',
  similarity: 82,
  profile: {
    name: 'Andrew K. Mensah',
    born: '1961',
    nationality: 'Ghanaian',
    position: 'Former regional transport official',
  },
}

const resolvedAs = (hit: ScreeningHit, verdict: HitVerdict): ScreeningHit => ({
  ...hit,
  resolution: { verdict, note: 'Checked the date of birth.', by: NADIA, at: '2026-12-14T10:00:00Z' },
})

const screening = (...hits: ScreeningHit[]): Screening => ({ ranAt: '2026-12-08T10:00:00Z', hits })

const PEP_MATCH = resolvedAs(PEP_HIT, 'true_match')
const PRESS_MATCH = resolvedAs({ ...PEP_HIT, list: 'adverse_media' }, 'true_match')

/** A UK business's answers, which with its country's 4 points decide its score before screening. */
const scoring = (kind: EntityKind, industry: Industry, monthlyVolume: MonthlyVolume): Partial<Application> => ({
  kind,
  businessProfile: { industry, countries: ['GB'], monthlyVolume },
})

const OVERRIDE: RiskOverride = {
  rating: 'low',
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
      automatic: 'medium',
      factors: [
        { name: 'country_risk', value: 'GB', adds: 4 },
        { name: 'industry', value: 'logistics_and_transport', adds: 8 },
        { name: 'expected_volumes', value: '100k_to_500k', adds: 12 },
        { name: 'entity_type', value: 'private_limited_company', adds: 4 },
        { name: 'screening', adds: 18 },
      ],
    })
  })

  it('takes the riskiest country the business trades with', () => {
    // Arrange
    const trading: Application = {
      ...KAPPA,
      businessProfile: { ...KAPPA.businessProfile, countries: ['GB', 'CN'] },
    }

    // Act
    const { factors } = riskAssessment(trading, screening())

    // Assert
    expect(factors[0]).toEqual({ name: 'country_risk', value: 'CN', adds: 12 })
  })

  it.each([
    ['not run yet', undefined, 0],
    ['without hits', screening(), 0],
    ['with its hit a false positive', screening(resolvedAs(PEP_HIT, 'false_positive')), 0],
    ['with a true PEP match', screening(PEP_MATCH), 25],
    ['with a true sanctions match', screening(resolvedAs({ ...PEP_HIT, list: 'sanctions' }, 'true_match')), 40],
  ])('scores screening %s', (_case, screened, adds) => {
    // Act
    const { factors } = riskAssessment(KAPPA, screened)

    // Assert
    expect(factors[4]).toEqual({ name: 'screening', adds })
  })

  // Each side of the canvas's two boundaries, reached by what the client answered and what screening found.
  const BOUNDARIES: [number, RiskRating, Partial<Application>, Screening][] = [
    [34, 'low', scoring('fund_or_holding_company', 'retail', '100k_to_500k'), screening()],
    [35, 'medium', scoring('private_limited_company', 'wholesale_trade', 'under_100k'), screening(PRESS_MATCH)],
    [64, 'medium', scoring('fintech_money_service_business', 'wholesale_trade', '2m_to_10m'), screening()],
    [65, 'high', scoring('fintech_e_money_institution', 'wholesale_trade', 'under_100k'), screening(PEP_MATCH)],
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
    expect(assessment.automatic).toBe('medium')
    expect(ratingOf(assessment)).toBe('low')
  })
})

describe('screeningFinding', () => {
  it.each([
    ['Not run', undefined],
    ['No hits', screening()],
    ['No open hits', screening(resolvedAs(PEP_HIT, 'false_positive'))],
    ['1 open PEP hit', screening(PEP_HIT)],
    ['2 open hits', screening(PEP_HIT, { ...PEP_HIT, id: 'kappa-sanctions', list: 'sanctions' })],
    ['True Adverse media match · 1 open PEP hit', screening(PEP_HIT, PRESS_MATCH)],
  ])('says “%s”', (finding, screened) => {
    // Act
    const said = screeningFinding(screened)

    // Assert
    expect(said).toBe(finding)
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
    const sanctionsMatch = resolvedAs({ ...PEP_HIT, id: 'kappa-sanctions', list: 'sanctions' }, 'true_match')

    // Act
    const sentence = whatResolvingWouldDo(KAPPA, screening(sanctionsMatch, PEP_HIT))

    // Assert
    expect(sentence).toBe(
      'High because the open PEP hit adds 18. Resolving it as a false positive brings the score to 68, High.',
    )
  })

  it('says nothing once no hit is open', () => {
    // Act, Assert
    expect(whatResolvingWouldDo(KAPPA, screening(resolvedAs(PEP_HIT, 'false_positive')))).toBeUndefined()
  })
})

describe('overrideRefusal', () => {
  const APPROVAL: Approval = {
    by: OWEN,
    title: 'compliance_analyst',
    note: 'All checked.',
    at: '2026-12-15T10:00:00Z',
  }
  const OVERRIDERS: [string, StaffTitle, Application, Approval[], OverrideRefusal | undefined][] = [
    ['a lead', 'compliance_lead', KAPPA, [], undefined],
    ['an analyst', 'compliance_analyst', KAPPA, [], 'not a lead'],
    ['a lead, on a decided case', 'compliance_lead', { ...KAPPA, status: 'approved' }, [], 'decided'],
    ['a lead, once the case has an approval', 'compliance_lead', KAPPA, [APPROVAL], 'has an approval'],
  ]

  it.each(OVERRIDERS)('lets %s override, or says why not', (_who, title, application, approvals, refusal) => {
    // Act, Assert
    expect(overrideRefusal(title, application, approvals)).toBe(refusal)
  })
})
