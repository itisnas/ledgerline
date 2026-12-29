import type {
  Application,
  Approval,
  Assignment,
  FieldCheck,
  Note,
  Person,
  RiskOverride,
  RiskRating,
  Screening,
} from '@/contract'
import { newReview, withResubmission } from '@/domain/compliance/review-record'
import { read, write, type StoredReview } from './db'

/**
 * Compliance's record of an application. Every submitted application has one, so a missing one is a bug, and it throws.
 */
export function reviewOf(applicationId: string) {
  const review = read().reviews.find((candidate) => candidate.applicationId === applicationId)
  if (!review) throw new Error(`No review for ${applicationId}`)

  return review
}

/** Opens compliance's record when a client submits. */
export function openReview(applicationId: string) {
  write((db) => {
    db.reviews.push({ applicationId, ...newReview() })
  })
}

function changeReview(applicationId: string, change: (review: StoredReview) => void) {
  write((db) => {
    const review = db.reviews.find((candidate) => candidate.applicationId === applicationId)
    if (!review) throw new Error(`No review for ${applicationId}`)

    change(review)
  })
}

/** Who holds the case now. */
export function storeReviewer(applicationId: string, reviewer: Person) {
  changeReview(applicationId, (review) => {
    review.reviewer = reviewer
  })
}

/** The reviewer's checks on an application's fields, as they now stand. */
export function storeChecks(applicationId: string, checks: FieldCheck[]) {
  changeReview(applicationId, (review) => {
    review.checks = checks
  })
}

export function storeScreening(applicationId: string, screening: Screening) {
  changeReview(applicationId, (review) => {
    review.screening = screening
  })
}

/** A lead's rating, in place of the automatic one. */
export function storeRiskOverride(applicationId: string, override: RiskOverride) {
  changeReview(applicationId, (review) => {
    review.riskOverride = override
  })
}

export function storeAssignment(applicationId: string, assignment: Assignment) {
  changeReview(applicationId, (review) => {
    review.assignment = assignment
  })
}

/** Keeps the case as the reviewer saw it when they sent it back, to show what the client changes; approvals start over. */
export function storeSentBack(applicationId: string, seen: Application) {
  changeReview(applicationId, (review) => {
    review.previous = seen
    review.resubmittedAt = undefined
    // What the client sends back is a new case to approve: an approval given before it doesn't stand.
    review.approvals = undefined
  })
}

/** Every approval so far: the decision records who agreed, and a High risk case waits on its second. */
export function storeApprovals(applicationId: string, approvals: Approval[]) {
  changeReview(applicationId, (review) => {
    review.approvals = approvals
  })
}

/** The rating the case was decided at, kept whatever the factors say later. */
export function storeDecision(applicationId: string, risk: RiskRating) {
  changeReview(applicationId, (review) => {
    review.decidedRisk = risk
  })
}

/** The client sent the case back to compliance. */
export function storeResubmission(application: Application, at: string) {
  changeReview(application.id, (review) => {
    Object.assign(review, withResubmission(review, application, at))
  })
}

/** An internal note, after the case's earlier ones. */
export function storeNote(applicationId: string, note: Note) {
  changeReview(applicationId, (review) => {
    review.notes = [...(review.notes ?? []), note]
  })
}

/** The case whose screening found `hitId`, if any. */
export const reviewWithHit = (hitId: string) =>
  read().reviews.find((review) => review.screening?.hits.some((hit) => hit.id === hitId))
