import type { Application, FieldCheck, SectionName } from '@/contract'
import { reviewFields } from '@/domain/compliance/review'
import type { StoredReview } from '../store/db'
import { SEED_APPLICATIONS } from './applications'
import { DECIDED_ELSEWHERE } from './other-clients'

function seeded(id: string) {
  const application = SEED_APPLICATIONS.find((candidate) => candidate.id === id)
  if (!application) throw new Error(`No seeded application ${id}`)

  return application
}

const verified = (section: SectionName, field: string): FieldCheck => ({ section, field, verdict: 'Verified' })

const verifiedSection = (application: Application, section: SectionName) =>
  reviewFields(application, section).map((field) => verified(section, field))

const KAPPA = seeded('kappa')

/** Nadia's review so far (canvas CmpWorkspace): two flags, Declarations not reached yet. */
const KAPPA_CHECKS: FieldCheck[] = [
  ...verifiedSection(KAPPA, 'Entity type'),
  verified('Company details', 'legalName'),
  verified('Company details', 'companyNumber'),
  verified('Company details', 'incorporatedOn'),
  {
    section: 'Company details',
    field: 'registeredAddress',
    verdict: 'Flagged',
    message:
      'The registered address you gave (Unit 5) doesn’t match Companies House (Unit 3). Please confirm your registered address, or update it with Companies House.',
  },
  verified('Company details', 'tradingName'),
  ...verifiedSection(KAPPA, 'Business profile'),
  ...verifiedSection(KAPPA, 'People'),
  ...verifiedSection(KAPPA, 'Verify your identity'),
  verified('Documents', 'incorporation'),
  {
    section: 'Documents',
    field: 'proofOfAddress',
    verdict: 'Flagged',
    message: 'The proof of address is older than 3 months. Please upload one dated after 18 September 2026.',
  },
  verified('Documents', 'ownershipChart'),
]

const RHO = seeded('rho')
const CLIENT_SECTIONS: SectionName[] = [
  'Entity type',
  'Company details',
  'People',
  'Verify your identity',
  'Documents',
  'Declarations and review',
]

/** Owen's review before the resubmission: everything but the changed monthly volume (canvas CmpResubmitted). */
const RHO_CHECKS: FieldCheck[] = [
  ...CLIENT_SECTIONS.flatMap((section) => verifiedSection(RHO, section)),
  ...reviewFields(RHO, 'Business profile')
    .filter((field) => field !== 'monthlyVolume')
    .map((field) => verified('Business profile', field)),
]

/** Compliance's own record of each submitted application (spec: seed data for the console). */
export const SEED_REVIEWS: StoredReview[] = [
  { applicationId: 'lambda', risk: 'Low', changedFields: [], checks: [] },
  { applicationId: 'kappa', risk: 'Medium', changedFields: [], checks: KAPPA_CHECKS },
  {
    applicationId: 'rho',
    risk: 'Low',
    resubmittedAt: '2026-12-14T16:20:00Z',
    changedFields: ['Monthly volume'],
    checks: RHO_CHECKS,
  },
  { applicationId: 'sigma', risk: 'High', changedFields: [], checks: [] },
  { applicationId: 'omicron', risk: 'Low', changedFields: [], checks: [] },
  { applicationId: 'theta', risk: 'Low', changedFields: [], checks: [] },
  { applicationId: 'nu', risk: 'High', changedFields: [], checks: [] },
  { applicationId: 'beta', risk: 'Low', changedFields: [], checks: [] },
  { applicationId: 'acme', risk: 'Low', changedFields: [], checks: [] },
  ...DECIDED_ELSEWHERE.map(({ id, risk }) => ({ applicationId: id, risk, changedFields: [], checks: [] })),
]
