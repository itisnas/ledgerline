import {
  HIT_VERDICT,
  RISK_FACTOR,
  RISK_RATING,
  type Application,
  type Approval,
  type Country,
  type EntityKind,
  type HitResolution,
  type Industry,
  type MonthlyVolume,
  type RiskAssessment,
  type RiskFactor,
  type RiskOverride,
  type RiskRating,
  type Screening,
  type ScreeningHit,
  type ScreeningList,
  type StaffTitle,
} from '@/contract'
import { isOpen } from '../onboarding/applications'
import { isLead } from './assignment'
import { RISK_RATING_LABEL, SCREENING_LIST_LABEL } from './labels'
import { isTrueMatch, openHits } from './screening'

/** Where the money goes: the usual trading partners, then those with weaker money-laundering controls. */
const COUNTRY_POINTS: Record<Country, number> = {
  GB: 4,
  AU: 4,
  CN: 12,
  DK: 4,
  FR: 4,
  DE: 4,
  HK: 12,
  IE: 4,
  JP: 4,
  NZ: 4,
  NO: 4,
  SG: 4,
  SE: 4,
  CH: 4,
  AE: 12,
  US: 4,
}

const INDUSTRY_POINTS: Record<Industry, number> = {
  wholesale_trade: 8,
  retail: 6,
  manufacturing: 6,
  technology_and_software: 6,
  professional_services: 4,
  financial_services: 16,
  logistics_and_transport: 8,
  construction_and_property: 10,
  hospitality_and_leisure: 8,
  health_and_care: 4,
  other: 12,
}

const VOLUME_POINTS: Record<MonthlyVolume, number> = {
  under_100k: 4,
  '100k_to_500k': 12,
  '500k_to_2m': 16,
  '2m_to_10m': 24,
  over_10m: 32,
}

/** Firms that hold or move other people's money score highest. */
const KIND_POINTS: Record<EntityKind, number> = {
  private_limited_company: 4,
  public_limited_company: 4,
  llp_or_partnership: 6,
  sole_trader: 6,
  fintech_payment_institution: 20,
  fintech_e_money_institution: 24,
  fintech_money_service_business: 28,
  fund_or_holding_company: 12,
}

const OPEN_HIT_POINTS = 18

const TRUE_MATCH_POINTS: Record<ScreeningList, number> = { sanctions: 40, pep: 25, adverse_media: 15 }

/** The riskiest country the business is from or trades with. */
function countryRisk({ companyDetails, businessProfile }: Application): RiskFactor {
  const countries = [...(companyDetails.country ? [companyDetails.country] : []), ...(businessProfile.countries ?? [])]
  const [riskiest] = countries.toSorted((a, b) => COUNTRY_POINTS[b] - COUNTRY_POINTS[a])
  if (!riskiest) return { name: RISK_FACTOR.country_risk, adds: 0 }

  return { name: RISK_FACTOR.country_risk, value: riskiest, adds: COUNTRY_POINTS[riskiest] }
}

function industry({ businessProfile }: Application): RiskFactor {
  if (!businessProfile.industry) return { name: RISK_FACTOR.industry, adds: 0 }

  return {
    name: RISK_FACTOR.industry,
    value: businessProfile.industry,
    adds: INDUSTRY_POINTS[businessProfile.industry],
  }
}

function expectedVolumes({ businessProfile }: Application): RiskFactor {
  const volume = businessProfile.monthlyVolume
  if (!volume) return { name: RISK_FACTOR.expected_volumes, adds: 0 }

  return { name: RISK_FACTOR.expected_volumes, value: volume, adds: VOLUME_POINTS[volume] }
}

function entityType({ kind }: Application): RiskFactor {
  if (!kind) return { name: RISK_FACTOR.entity_type, adds: 0 }

  return { name: RISK_FACTOR.entity_type, value: kind, adds: KIND_POINTS[kind] }
}

/** "1 open PEP hit", "2 open hits". */
function openHitsText(open: ScreeningHit[]) {
  if (open.length === 1) return `1 open ${SCREENING_LIST_LABEL[open[0].list]} hit`

  return `${open.length} open hits`
}

/** What screening found, in words: true matches first, as they weigh most; then hits still open. */
export function screeningFinding(screening: Screening | undefined) {
  if (!screening) return 'Not run'

  const open = openHits(screening)
  const matches = screening.hits.filter(isTrueMatch).map((hit) => `True ${SCREENING_LIST_LABEL[hit.list]} match`)
  const parts = [...matches, ...(open.length ? [openHitsText(open)] : [])]
  if (parts.length) return parts.join(' · ')

  return screening.hits.length ? 'No open hits' : 'No hits'
}

function screeningRisk(screening: Screening | undefined): RiskFactor {
  if (!screening) return { name: RISK_FACTOR.screening, adds: 0 }

  const open = openHits(screening)
  const matched = screening.hits.filter(isTrueMatch)
  const adds = open.length * OPEN_HIT_POINTS + matched.reduce((sum, hit) => sum + TRUE_MATCH_POINTS[hit.list], 0)

  return { name: RISK_FACTOR.screening, adds }
}

/** Low 0–34, Medium 35–64, High 65 and over (canvas CmpRisk). */
function ratingFor(score: number): RiskRating {
  if (score >= 65) return RISK_RATING.high
  if (score >= 35) return RISK_RATING.medium

  return RISK_RATING.low
}

/** The rating the case goes by: a lead's override stands in for the automatic one. */
export const ratingOf = (assessment: RiskAssessment) => assessment.override?.rating ?? assessment.automatic

/**
 * The automatic score from country risk, industry, expected volumes, entity type and screening (spec: risk
 * assessment), and a lead's override if there is one.
 */
export function riskAssessment(application: Application, screening?: Screening, override?: RiskOverride) {
  const factors = [
    countryRisk(application),
    industry(application),
    expectedVolumes(application),
    entityType(application),
    screeningRisk(screening),
  ]
  const score = Math.min(
    100,
    factors.reduce((sum, factor) => sum + factor.adds, 0),
  )
  const assessment: RiskAssessment = { score, automatic: ratingFor(score), factors }

  return override ? { ...assessment, override } : assessment
}

/** The score were every open hit closed as a false positive. */
function ifResolvedAsFalsePositives(application: Application, screening: Screening) {
  const resolution: HitResolution = {
    verdict: HIT_VERDICT.false_positive,
    note: '',
    by: { id: '', name: '' },
    at: screening.ranAt,
  }
  const hits = screening.hits.map((hit) => (hit.resolution ? hit : { ...hit, resolution }))

  return riskAssessment(application, { ...screening, hits })
}

/** "Medium because the open PEP hit adds 18. Resolving it as a false positive brings the score to 28, Low." */
export function whatResolvingWouldDo(application: Application, screening: Screening | undefined) {
  const open = openHits(screening)
  if (!screening || !open.length) return undefined

  const { automatic } = riskAssessment(application, screening)
  const cleared = ifResolvedAsFalsePositives(application, screening)
  const adds = open.length * OPEN_HIT_POINTS
  const because =
    open.length === 1
      ? `the open ${SCREENING_LIST_LABEL[open[0].list]} hit adds ${adds}. Resolving it as a false positive`
      : `the ${open.length} open hits add ${adds}. Resolving them as false positives`

  return `${RISK_RATING_LABEL[automatic]} because ${because} brings the score to ${cleared.score}, ${RISK_RATING_LABEL[cleared.automatic]}.`
}

export type OverrideRefusal = 'not a lead' | 'decided' | 'has an approval'

/**
 * Only a lead overrides the rating, and only while the case is open and unapproved: once an approval is given, a new
 * rating would change how many it needs (spec: compliance lead).
 */
export function overrideRefusal(
  title: StaffTitle,
  application: Application,
  approvals: Approval[],
): OverrideRefusal | undefined {
  if (!isLead(title)) return 'not a lead'
  if (!isOpen(application)) return 'decided'
  if (approvals.length > 0) return 'has an approval'

  return undefined
}
