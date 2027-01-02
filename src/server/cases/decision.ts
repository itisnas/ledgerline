import {
  CHECK_VERDICT,
  PROBLEM_CODE,
  type ApproveRequest,
  type Me,
  type RejectRequest,
  type SendInfoRequest,
} from '@/contract'
import {
  approvalGaps,
  approverOf,
  approvalRefusal,
  approvalsNeeded,
  approved,
  rejected,
  rejectionRefusal,
  type ApprovalRefusal,
  type RejectionRefusal,
} from '@/domain/compliance/approval'
import { approvedEvent, infoRequestedEvent, rejectedEvent } from '@/domain/compliance/audit'
import {
  flaggedRequests,
  infoRequestRefusal,
  sentBack,
  type InfoRequestRefusal,
} from '@/domain/compliance/info-request'
import { riskOf } from '@/domain/compliance/queue'
import { withVerdict } from '@/domain/compliance/review'
import { personOf } from '@/domain/names'
import type { WordedCode } from '../problems'
import { problem } from '../responses'
import { published, storeApplication } from '../store/applications'
import { recordAudit } from '../store/audit'
import type { StoredApplication } from '../store/db'
import { reviewOf, storeApprovals, storeDecision, storeSentBack } from '../store/reviews'
import { caseFile, CHECKS_REFUSED, itemOf } from './case-file'

const INFO_REQUEST_REFUSED = {
  ...CHECKS_REFUSED,
  'sent back': PROBLEM_CODE.case_sent_back,
  'nothing flagged': PROBLEM_CODE.nothing_flagged,
} satisfies Record<InfoRequestRefusal, WordedCode>

export function requestInfo(reviewer: Me, application: StoredApplication, { note }: SendInfoRequest) {
  const { checks } = reviewOf(application.id)
  const refusal = infoRequestRefusal(itemOf(application), reviewer.id, checks)
  if (refusal) return problem(INFO_REQUEST_REFUSED[refusal])

  const at = new Date().toISOString()
  const changed = sentBack(application, flaggedRequests(checks), note, at)
  storeApplication(application.id, () => changed)
  storeSentBack(application.id, published(application))

  recordAudit({ application, by: reviewer, at }, [
    infoRequestedEvent(application, withVerdict(checks, CHECK_VERDICT.flagged)),
  ])

  return caseFile(changed)
}

const APPROVAL_REFUSED = {
  ...CHECKS_REFUSED,
  'sent back': PROBLEM_CODE.case_sent_back,
  'not ready': PROBLEM_CODE.case_not_ready,
  'no lead': PROBLEM_CODE.approval_needs_lead,
  'approved already': PROBLEM_CODE.approval_needs_someone_else,
} satisfies Record<ApprovalRefusal, WordedCode>

export function approve(me: Me, application: StoredApplication, { note }: ApproveRequest) {
  const approver = approverOf(me)
  const review = reviewOf(application.id)
  const approvals = review.approvals ?? []
  const gaps = approvalGaps(application, review.checks, review.screening)

  const refusal = approvalRefusal(itemOf(application), approver, gaps, approvals)
  if (refusal) return problem(APPROVAL_REFUSED[refusal])

  const at = new Date().toISOString()
  const given = [...approvals, { note, by: personOf(approver), title: approver.title, at }]
  const risk = riskOf(application, review)

  const needed = approvalsNeeded(risk)
  storeApprovals(application.id, given)
  recordAudit({ application, by: me, at }, [approvedEvent({ risk, given, needed })])
  if (given.length < needed) return caseFile(application)

  const changed = approved(application, at)
  storeApplication(application.id, () => changed)
  storeDecision(application.id, risk)

  return caseFile(changed)
}

const REJECTION_REFUSED = {
  ...CHECKS_REFUSED,
  'sent back': PROBLEM_CODE.case_sent_back,
} satisfies Record<RejectionRefusal, WordedCode>

export function reject(
  reviewer: Me,
  application: StoredApplication,
  { reason, message: explanation, note }: RejectRequest,
) {
  const refusal = rejectionRefusal(itemOf(application), reviewer.id)
  if (refusal) return problem(REJECTION_REFUSED[refusal])

  const at = new Date().toISOString()
  const review = reviewOf(application.id)
  const changed = rejected(application, explanation, at)
  storeApplication(application.id, () => changed)
  storeDecision(application.id, riskOf(application, review))
  recordAudit({ application, by: reviewer, at }, [rejectedEvent(reason, note)])

  return caseFile(changed)
}
