import { z } from 'zod'
import {
  Application,
  Approval,
  Assignment,
  FieldCheck,
  IsoDateTime,
  Note,
  Person,
  RiskOverride,
  RiskRating,
  Screening,
  type FieldRef,
} from '@/contract'
import { changedFields, withoutChecksOn } from './changes'

/** What compliance holds about an application apart from the application itself. */
export const ReviewRecord = z.object({
  /** Who holds the case; absent until someone does. The application gives its client only their name. */
  reviewer: Person.optional(),
  /** The application as its reviewer last saw it, when they sent it back to the client. */
  previous: Application.optional(),
  /** When the client sent it back to compliance, until the reviewer sends it to them again. */
  resubmittedAt: IsoDateTime.optional(),
  /** Absent for a case its reviewer claimed. */
  assignment: Assignment.optional(),
  checks: z.array(FieldCheck),
  /** Absent until the case is first claimed. */
  screening: Screening.optional(),
  riskOverride: RiskOverride.optional(),
  /** Absent until someone approves; a High risk case holds one while it waits for the second. */
  approvals: z.array(Approval).optional(),
  /** A decided case keeps the rating it was decided at, whatever the factors say later. */
  decidedRisk: RiskRating.optional(),
  /** Internal, oldest first; absent until someone writes one. */
  notes: z.array(Note).optional(),
})
export type ReviewRecord = z.infer<typeof ReviewRecord>

/** Compliance's record of a case it has just received. */
export const newReview = (): ReviewRecord => ({ checks: [] })

/** The fields the client changed when they last resubmitted, measured against what the reviewer last saw. */
export function changesSinceReview(application: Application, review: ReviewRecord): FieldRef[] {
  if (!review.resubmittedAt || !review.previous) return []

  return changedFields(review.previous, application)
}

/** The review once the client resubmits at `at`: the fields they changed lose their checks, to be reviewed again. */
export function withResubmission(review: ReviewRecord, application: Application, at: string): ReviewRecord {
  const resubmittedReview = { ...review, resubmittedAt: at }

  return {
    ...resubmittedReview,
    checks: withoutChecksOn(review.checks, changesSinceReview(application, resubmittedReview)),
  }
}
