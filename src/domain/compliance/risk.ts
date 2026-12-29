import type {
  Application,
  Approval,
  Country,
  EntityKind,
  HitResolution,
  Industry,
  MonthlyVolume,
  RiskAssessment,
  RiskFactor,
  RiskOverride,
  RiskRating,
  Screening,
  ScreeningHit,
  ScreeningList,
  StaffTitle,
} from '@/contract'
import { isOpen } from '../onboarding/applications'
import { isLead } from './assignment'
import { isTrueMatch, openHits } from './screening'

/** Where the money goes: the usual trading partners, then those with weaker money-laundering controls. */
const COUNTRY_POINTS: Record<Country, number> = {
  'United Kingdom': 4,
  Australia: 4,
  China: 12,
  Denmark: 4,
  France: 4,
  Germany: 4,
  'Hong Kong': 12,
  Ireland: 4,
  Japan: 4,
  'New Zealand': 4,
  Norway: 4,
  Singapore: 4,
  Sweden: 4,
  Switzerland: 4,
  'United Arab Emirates': 12,
  'United States': 4,
}

const INDUSTRY_POINTS: Record<Industry, number> = {
  'Wholesale trade': 8,
  Retail: 6,
  Manufacturing: 6,
  'Technology and software': 6,
  'Professional services': 4,
  'Financial services': 16,
  'Logistics and transport': 8,
  'Construction and property': 10,
  'Hospitality and leisure': 8,
  'Health and care': 4,
  Other: 12,
}

const VOLUME_POINTS: Record<MonthlyVolume, number> = {
  'Under 100k': 4,
  '100k–500k': 12,
  '500k–2m': 16,
  '2m–10m': 24,
  'Over 10m': 32,
}

/** Firms that hold or move other people's money score highest. */
const KIND_POINTS: Record<EntityKind, number> = {
  'Private limited company': 4,
  'Public limited company': 4,
  'LLP or partnership': 6,
  'Sole trader': 6,
  'Fintech (PSP)': 20,
  'Fintech (EMI)': 24,
  'Fintech (MSB)': 28,
  'Fund or holding company': 12,
}

const OPEN_HIT_POINTS = 18

const TRUE_MATCH_POINTS: Record<ScreeningList, number> = { Sanctions: 40, PEP: 25, 'Adverse media': 15 }

const NOT_GIVEN = { value: 'Not given', adds: 0 }

/** The riskiest country the business is from or trades with. */
function countryRisk({ companyDetails, businessProfile }: Application): RiskFactor {
  const countries = [...(companyDetails.country ? [companyDetails.country] : []), ...(businessProfile.countries ?? [])]
  const riskiest = countries.toSorted((a, b) => COUNTRY_POINTS[b] - COUNTRY_POINTS[a])[0]
  if (!riskiest) return { name: 'Country risk', ...NOT_GIVEN }

  return { name: 'Country risk', value: riskiest, adds: COUNTRY_POINTS[riskiest] }
}

function industry({ businessProfile }: Application): RiskFactor {
  if (!businessProfile.industry) return { name: 'Industry', ...NOT_GIVEN }

  return { name: 'Industry', value: businessProfile.industry, adds: INDUSTRY_POINTS[businessProfile.industry] }
}

/** "£100k–500k a month", from the client's "100k–500k". */
function expectedVolumes({ businessProfile }: Application): RiskFactor {
  const volume = businessProfile.monthlyVolume
  if (!volume) return { name: 'Expected volumes', ...NOT_GIVEN }

  return { name: 'Expected volumes', value: `${volume.replace(/\d/, '£$&')} a month`, adds: VOLUME_POINTS[volume] }
}

function entityType({ kind }: Application): RiskFactor {
  if (!kind) return { name: 'Entity type', ...NOT_GIVEN }

  return { name: 'Entity type', value: kind, adds: KIND_POINTS[kind] }
}

/** "1 open PEP hit", "2 open hits". */
function openHitsText(open: ScreeningHit[]) {
  if (open.length === 1) return `1 open ${open[0].list} hit`

  return `${open.length} open hits`
}

/** True matches first, as they weigh most; then hits still open. */
function screeningText({ hits }: Screening, open: ScreeningHit[]) {
  const matches = hits.filter(isTrueMatch).map((hit) => `True ${hit.list} match`)
  const parts = [...matches, ...(open.length ? [openHitsText(open)] : [])]
  if (parts.length) return parts.join(' · ')

  return hits.length ? 'No open hits' : 'No hits'
}

function screeningRisk(screening: Screening | undefined): RiskFactor {
  if (!screening) return { name: 'Screening', value: 'Not run', adds: 0 }

  const open = openHits(screening)
  const matched = screening.hits.filter(isTrueMatch)
  const adds = open.length * OPEN_HIT_POINTS + matched.reduce((sum, hit) => sum + TRUE_MATCH_POINTS[hit.list], 0)

  return { name: 'Screening', value: screeningText(screening, open), adds }
}

/** Low 0–34, Medium 35–64, High 65 and over (canvas CmpRisk). */
function ratingFor(score: number): RiskRating {
  if (score >= 65) return 'High'
  if (score >= 35) return 'Medium'

  return 'Low'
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
    verdict: 'False positive',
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
      ? `the open ${open[0].list} hit adds ${adds}. Resolving it as a false positive`
      : `the ${open.length} open hits add ${adds}. Resolving them as false positives`

  return `${automatic} because ${because} brings the score to ${cleared.score}, ${cleared.automatic}.`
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
