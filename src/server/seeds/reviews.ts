import {
  CHECK_VERDICT,
  HIT_VERDICT,
  RISK_RATING,
  SECTION,
  MONTHLY_VOLUME,
  type Application,
  type FieldCheck,
  type Person,
  type Screening,
  type SectionName,
} from '@/contract'
import { reviewFields } from '@/domain/compliance/review'
import { screened, withResolution } from '@/domain/compliance/screening'
import type { StoredReview } from '../store/db'
import { SEED_APPLICATIONS } from './applications'
import { DECIDED_ELSEWHERE } from './other-clients'
import { ACME, BETA, KAPPA, LAMBDA, NU, THETA } from './entity-ids'
import { NADIA, OWEN } from './user-ids'

function seeded(id: string) {
  const application = SEED_APPLICATIONS.find((candidate) => candidate.id === id)
  if (!application) throw new Error(`No seeded application ${id}`)

  return application
}

const verified = (section: SectionName, field: string): FieldCheck => ({
  section,
  field,
  verdict: CHECK_VERDICT.verified,
})

const verifiedSection = (application: Application, section: SectionName) =>
  reviewFields(application, section).map((field) => verified(section, field))

const KAPPA_APPLICATION = seeded(KAPPA)

/** Nadia's review so far (canvas CmpWorkspace): two flags, Declarations not reached yet. */
const KAPPA_CHECKS: FieldCheck[] = [
  ...verifiedSection(KAPPA_APPLICATION, SECTION.entity_type),
  verified(SECTION.company_details, 'legalName'),
  verified(SECTION.company_details, 'companyNumber'),
  verified(SECTION.company_details, 'incorporatedOn'),
  {
    section: SECTION.company_details,
    field: 'registeredAddress',
    verdict: CHECK_VERDICT.flagged,
    message:
      'The registered address you gave (Unit 5) doesn’t match Companies House (Unit 3). Please confirm your registered address, or update it with Companies House.',
  },
  verified(SECTION.company_details, 'tradingName'),
  ...verifiedSection(KAPPA_APPLICATION, SECTION.business_profile),
  ...verifiedSection(KAPPA_APPLICATION, SECTION.people),
  ...verifiedSection(KAPPA_APPLICATION, SECTION.identity),
  verified(SECTION.documents, 'incorporation'),
  {
    section: SECTION.documents,
    field: 'proofOfAddress',
    verdict: CHECK_VERDICT.flagged,
    message: 'The proof of address is older than 3 months. Please upload one dated after 18 September 2026.',
  },
  verified(SECTION.documents, 'ownershipChart'),
]

const RHO = seeded('rho')
const CLIENT_SECTIONS: SectionName[] = [
  SECTION.entity_type,
  SECTION.company_details,
  SECTION.people,
  SECTION.identity,
  SECTION.documents,
  SECTION.declarations,
]

/** Owen's review before the resubmission: everything but the changed monthly volume (canvas CmpResubmitted). */
const RHO_CHECKS: FieldCheck[] = [
  ...CLIENT_SECTIONS.flatMap((section) => verifiedSection(RHO, section)),
  ...reviewFields(RHO, SECTION.business_profile)
    .filter((field) => field !== 'monthlyVolume')
    .map((field) => verified(SECTION.business_profile, field)),
]

/** Rho as Owen sent it back on 11 December, before Priya raised its monthly volume (canvas CmpResubmitted). */
const RHO_BEFORE: Application = {
  ...RHO,
  businessProfile: { ...RHO.businessProfile, monthlyVolume: MONTHLY_VOLUME['100k_to_500k'] },
}

const LAMBDA_APPLICATION = seeded(LAMBDA)

/** A possible match the reviewer closed as someone else. */
function falsePositive(application: Application, ranAt: string, by: Person, at: string): Screening {
  const screening = screened(application, ranAt)
  const [hit] = screening.hits
  if (!hit) throw new Error(`${application.id} was seeded without a director to screen`)

  return withResolution(screening, hit.id, {
    verdict: HIT_VERDICT.false_positive,
    note: 'Different date of birth and nationality. Not our applicant.',
    by,
    at,
  })
}

const RECORDS: StoredReview[] = [
  {
    applicationId: LAMBDA,
    // The canvas's bell: "Lambda Pay assigned to you · By Owen Price", when its review started.
    assignment: { by: OWEN, at: '2026-12-03T10:00:00Z' },
    previous: LAMBDA_APPLICATION,
    checks: [],
    screening: falsePositive(LAMBDA_APPLICATION, '2026-12-03T10:00:00Z', NADIA, '2026-12-03T11:00:00Z'),
    // Its factors make it Medium; the canvas's queue has it Low.
    riskOverride: {
      rating: RISK_RATING.low,
      reason: 'Authorised by the FCA since 2019, with its safeguarding audited every year.',
      by: NADIA,
      at: '2026-12-03T11:30:00Z',
    },
  },
  // Checked on the day it came in (canvas CmpScreening); its PEP hit still open.
  {
    applicationId: KAPPA,
    checks: KAPPA_CHECKS,
    // The canvas's Notes and audit section.
    notes: [
      {
        id: 'note-kappa-1',
        by: OWEN,
        at: '2026-12-10T14:05:00Z',
        text: 'Address on the utility bill matches the application, not Companies House. Probably a recent move; worth asking.',
      },
      {
        id: 'note-kappa-2',
        by: NADIA,
        at: '2026-12-14T09:40:00Z',
        text: 'Agreed. Flagging the registered address and holding the PEP hit until the DOB is checked.',
      },
    ],
    screening: screened(KAPPA_APPLICATION, '2026-12-08T09:00:00Z'),
  },
  {
    applicationId: 'rho',
    resubmittedAt: '2026-12-14T16:20:00Z',
    previous: RHO_BEFORE,
    checks: RHO_CHECKS,
    screening: falsePositive(RHO, '2026-12-11T09:00:00Z', OWEN, '2026-12-11T09:40:00Z'),
  },
  { applicationId: 'sigma', checks: [] },
  { applicationId: 'omicron', checks: [] },
  { applicationId: THETA, decidedRisk: RISK_RATING.low, checks: [] },
  { applicationId: NU, decidedRisk: RISK_RATING.high, checks: [] },
  { applicationId: BETA, decidedRisk: RISK_RATING.low, checks: [] },
  { applicationId: ACME, decidedRisk: RISK_RATING.low, checks: [] },
  ...DECIDED_ELSEWHERE.map(({ id, risk }) => ({ applicationId: id, decidedRisk: risk, checks: [] })),
]

/** Who holds a seeded case: its application gives their name. */
function reviewerOf(id: string) {
  const { reviewer } = seeded(id)
  if (!reviewer) return undefined

  const person = [NADIA, OWEN].find(({ name }) => name === reviewer)
  if (!person) throw new Error(`${id} was seeded with a reviewer who isn’t on the team: ${reviewer}`)

  return person
}

/** Compliance's own record of each submitted application (spec: seed data for the console). */
export const SEED_REVIEWS: StoredReview[] = RECORDS.map((record) => ({
  ...record,
  reviewer: reviewerOf(record.applicationId),
}))
