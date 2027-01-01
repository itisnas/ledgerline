import {
  REVIEW_STATE,
  RISK_RATING,
  APPLICATION_STATUS,
  SectionName,
  type Application,
  type Approval,
  type FieldCheck,
  type Person,
  type RiskRating,
  type Screening,
  type StaffTitle,
} from '@/contract'
import { isOpen } from '../onboarding/applications'
import { isLead } from './assignment'
import { checksRefusal, sectionReview, type HeldCase, type Refusal } from './review'
import { blocksApproval, openHits } from './screening'

/** What still stands between a case and approval (spec: compliance rules). */
export type ApprovalGaps = { sections: number; hits: number; sanctionsMatch: boolean }

/**
 * An application can be approved only when every section is verified and every screening hit is resolved, with no
 * true sanctions match.
 */
export function approvalGaps(
  application: Application,
  checks: FieldCheck[],
  screening: Screening | undefined,
): ApprovalGaps {
  return {
    sections: SectionName.options.filter(
      (section) => sectionReview(application, section, checks) !== REVIEW_STATE.verified,
    ).length,
    hits: openHits(screening).length,
    sanctionsMatch: blocksApproval(screening),
  }
}

const isReady = ({ sections, hits, sanctionsMatch }: ApprovalGaps) => !sections && !hits && !sanctionsMatch

/** High risk needs a second approval (spec: four-eyes rule). */
export const approvalsNeeded = (risk: RiskRating) => (risk === RISK_RATING.high ? 2 : 1)

export type Approver = Person & { title: StaffTitle }

/** A member of the compliance team, as an approver. Only staff reach the console, so a missing title is a bug. */
export function approverOf({ id, name, title }: Person & { title?: StaffTitle }): Approver {
  if (!title) throw new Error(`${name} reached the compliance console without a staff title`)

  return { id, name, title }
}

/** A High risk case's second approval needs a lead only when an analyst gave the first: one of the two is a lead. */
export const secondNeedsALead = (approvals: Approval[]) => !approvals.some(({ title }) => isLead(title))

export type ApprovalRefusal = 'decided' | 'sent back' | 'not ready' | 'not yours' | 'no lead' | 'approved already'

/**
 * The case's reviewer gives the first approval, once nothing is left. A High risk case's second comes from someone
 * else, and one of the two is a lead: a lead reviewing their own case gets the second from an analyst.
 */
export function approvalRefusal(
  held: HeldCase,
  approver: Approver,
  gaps: ApprovalGaps,
  approvals: Approval[],
): ApprovalRefusal | undefined {
  if (!isOpen(held)) return 'decided'
  if (held.status === APPLICATION_STATUS.more_information_needed) return 'sent back'
  if (!isReady(gaps)) return 'not ready'
  if (!approvals.length) return held.reviewer?.id === approver.id ? undefined : 'not yours'
  if (approvals.some((approval) => approval.by.id === approver.id)) return 'approved already'
  if (secondNeedsALead(approvals) && !isLead(approver.title)) return 'no lead'

  return undefined
}

/** How long after the approval the accounts open, and the entity goes Active. */
const OPENING_MS = 5000

export function approved<A extends Application>(application: A, at: string): A {
  const liveAt = new Date(Date.parse(at) + OPENING_MS).toISOString()

  return { ...application, status: APPLICATION_STATUS.approved, decidedAt: at, liveAt }
}

export const isLive = (application: Application, now: number) =>
  application.liveAt !== undefined && Date.parse(application.liveAt) <= now

export type RejectionRefusal = Refusal | 'sent back'

/** Only the case's reviewer rejects it, while it is in review: nothing need be verified first. */
export function rejectionRefusal(held: HeldCase, userId: string): RejectionRefusal | undefined {
  const refusal = checksRefusal(held, userId)
  if (refusal) return refusal

  return held.status === APPLICATION_STATUS.more_information_needed ? 'sent back' : undefined
}

/** Rejected for good, with the explanation the client sees word for word. */
export function rejected<A extends Application>(application: A, explanation: string, at: string): A {
  return { ...application, status: APPLICATION_STATUS.rejected, decidedAt: at, rejectionReason: explanation }
}
