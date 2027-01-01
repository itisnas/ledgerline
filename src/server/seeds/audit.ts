import {
  CHECK_VERDICT,
  REJECTION_CATEGORY,
  SECTION,
  APPLICATION_STATUS,
  type AuditEntry,
  type FieldRef,
  type Person,
  type RejectionCategory,
} from '@/contract'
import {
  approvedEvent,
  assignedEvent,
  checkEvents,
  claimedEvent,
  hitResolvedEvent,
  infoRequestedEvent,
  rejectedEvent,
  resubmittedEvent,
  riskOverriddenEvent,
  submittedEvent,
  type AuditEvent,
} from '@/domain/compliance/audit'
import { changedFields } from '@/domain/compliance/changes'
import { withVerdict } from '@/domain/compliance/review'
import { ratingOf, riskAssessment } from '@/domain/compliance/risk'
import { personOf } from '@/domain/names'
import { personName } from '@/domain/onboarding/people'
import type { StoredApplication, StoredReview } from '../store/db'
import { SEED_USERS } from './accounts'
import { SEED_APPLICATIONS } from './applications'
import { SEED_REVIEWS } from './reviews'
import { KAPPA, LAMBDA, NU } from './entity-ids'
import { DANIEL } from './person-ids'

/** When a reviewer checked a seeded case's fields: Kappa's verified, then flagged (canvas CmpWorkspace's Audit). */
const CHECKED_AT: Record<string, { verified: string; flagged: string }> = {
  [KAPPA]: { verified: '2026-12-14T09:31:00Z', flagged: '2026-12-14T09:42:00Z' },
  rho: { verified: '2026-12-11T11:00:00Z', flagged: '2026-12-11T11:00:00Z' },
}

/** What a seeded request for more information asked for, as the client's requests now read (canvas CmpAudit). */
const REQUESTED: Record<string, FieldRef[]> = {
  [LAMBDA]: [
    { section: SECTION.documents, field: 'proofOfAddress' },
    { section: SECTION.people, field: `${DANIEL}.dateOfBirth` },
  ],
  rho: [{ section: SECTION.business_profile, field: 'monthlyVolume' }],
}

/** Why each seeded rejection was made; Nu Ventures's explanation to Andrew names its source of funds. */
const REJECTED_BECAUSE: Record<string, RejectionCategory> = {
  [NU]: REJECTION_CATEGORY.source_of_funds,
  tidewell: REJECTION_CATEGORY.high_risk_jurisdiction,
  northgate: REJECTION_CATEGORY.identity_unverified,
  redwood: REJECTION_CATEGORY.prohibited_business,
}

type Step = { at: string | undefined; by: Person | undefined; events: AuditEvent[] }

/** The client who sent it: a demo user, or for another client, the person applying. */
function clientOf(application: StoredApplication): Person | undefined {
  const user = SEED_USERS.find((candidate) => candidate.id === application.userId)
  const [applicant] = application.people

  if (user) return personOf(user)

  return applicant && { id: application.userId, name: personName(applicant) }
}

function reviewStart(application: StoredApplication, review: StoredReview): Step {
  if (review.assignment)
    return { ...review.assignment, events: [assignedEvent((review.reviewer ?? review.assignment.by).name)] }

  return { at: application.reviewStartedAt, by: review.reviewer, events: [claimedEvent()] }
}

function checkSteps(application: StoredApplication, review: StoredReview): Step[] {
  const at = CHECKED_AT[application.id]

  return [
    {
      at: at?.verified,
      by: review.reviewer,
      events: checkEvents(application, withVerdict(review.checks, CHECK_VERDICT.verified)),
    },
    {
      at: at?.flagged,
      by: review.reviewer,
      events: checkEvents(application, withVerdict(review.checks, CHECK_VERDICT.flagged)),
    },
  ]
}

const hitSteps = (review: StoredReview): Step[] =>
  (review.screening?.hits ?? []).flatMap((hit) =>
    hit.resolution ? [{ ...hit.resolution, events: [hitResolvedEvent(hit, hit.resolution)] }] : [],
  )

function overrideStep(application: StoredApplication, review: StoredReview): Step {
  const { riskOverride, screening } = review
  if (!riskOverride) return { at: undefined, by: undefined, events: [] }

  const automatic = ratingOf(riskAssessment(application, screening))

  return { ...riskOverride, events: [riskOverriddenEvent(automatic, riskOverride)] }
}

function resubmittedStep(application: StoredApplication, review: StoredReview): Step {
  const events = review.previous ? [resubmittedEvent(application, changedFields(review.previous, application))] : []

  return { at: review.resubmittedAt, by: clientOf(application), events }
}

function decisionEvents({ id, status }: StoredApplication, { reviewer, decidedRisk }: StoredReview): AuditEvent[] {
  if (!reviewer) return []
  if (status === APPLICATION_STATUS.rejected) return [rejectedEvent(REJECTED_BECAUSE[id] ?? REJECTION_CATEGORY.other)]
  if (status !== APPLICATION_STATUS.approved || !decidedRisk) return []

  return [approvedEvent({ risk: decidedRisk, given: [{ by: reviewer }], needed: 1 })]
}

/** What the client was asked for: as their requests read, or else every field the reviewer flagged. */
const requestedOf = (application: StoredApplication, review: StoredReview) =>
  REQUESTED[application.id] ?? withVerdict(review.checks, CHECK_VERDICT.flagged)

/** A seeded case's past, in the order it happened, as its reviewers and client would have left it. */
function historyOf(application: StoredApplication, review: StoredReview): Step[] {
  return [
    { at: application.submittedAt, by: clientOf(application), events: [submittedEvent()] },
    reviewStart(application, review),
    ...checkSteps(application, review),
    ...hitSteps(review),
    overrideStep(application, review),
    {
      at: application.infoRequestedAt,
      by: review.reviewer,
      events: [infoRequestedEvent(application, requestedOf(application, review))],
    },
    resubmittedStep(application, review),
    { at: application.decidedAt, by: review.reviewer, events: decisionEvents(application, review) },
  ]
}

function reviewFor(application: StoredApplication) {
  return SEED_REVIEWS.find((review) => review.applicationId === application.id)
}

/** A step that didn't happen to this case has no time or no one; its events are left out. */
const entriesOf = (application: StoredApplication, { at, by, events }: Step) =>
  at && by && events.length
    ? events.map((event) => ({ at, by, applicationId: application.id, entityName: application.entityName, ...event }))
    : []

/** Every seeded case's history, oldest first, as the log would hold it (spec: the audit log of every action). */
export const SEED_AUDIT: AuditEntry[] = SEED_APPLICATIONS.flatMap((application) => {
  const review = reviewFor(application)

  return review ? historyOf(application, review).flatMap((step) => entriesOf(application, step)) : []
})
  .sort((a, b) => a.at.localeCompare(b.at))
  .map((entry, index) => ({ id: `audit-seed-${index + 1}`, ...entry }))
