import {
  endpoints,
  type ApproveRequest,
  type CaseFile,
  type FieldCheck,
  type Me,
  type OverrideRiskRequest,
  type QueueItem,
  type RejectRequest,
  type ResolveHitRequest,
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
import {
  approvedEvent,
  assignedEvent,
  checkEvents,
  claimedEvent,
  hitResolvedEvent,
  infoRequestedEvent,
  rejectedEvent,
  riskOverriddenEvent,
} from '@/domain/compliance/audit'
import { assigned, claimed, isLead } from '@/domain/compliance/assignment'
import {
  flaggedRequests,
  infoRequestRefusal,
  sentBack,
  type InfoRequestRefusal,
} from '@/domain/compliance/info-request'
import { bySubmission, changesSinceReview, isSubmitted, queueItem, riskOf } from '@/domain/compliance/queue'
import { checksRefusal, unknownFields, withChecks, withVerdict, type Refusal } from '@/domain/compliance/review'
import { overrideRefusal, riskAssessment, type OverrideRefusal } from '@/domain/compliance/risk'
import { hitRefusal, screened, withResolution, type HitRefusal } from '@/domain/compliance/screening'
import { latency, route, routeWithBody } from '../http'
import { staffOnly } from '../guards'
import { problem } from '../responses'
import { allApplications, published, storeApplication } from '../store/applications'
import { allAudit, auditOf, recordAudit } from '../store/audit'
import type { StoredApplication } from '../store/db'
import { registeredCompany } from '../seeds/companies-house'
import {
  reviewOf,
  reviewWithHit,
  storeChecks,
  storeRiskOverride,
  storeScreening,
  storeApprovals,
  storeAssignment,
  storeDecision,
  storeNote,
  storeSentBack,
} from '../store/reviews'
import { currentUser, reviewers } from '../store/users'

/** Runs `then` for compliance staff with a submitted application; otherwise answers why not. */
function withCase(id: string, then: (reviewer: Me, application: StoredApplication) => Response | QueueItem | CaseFile) {
  const refused = staffOnly()
  if (refused) return refused

  const reviewer = currentUser()
  if (!reviewer) throw new Error('staffOnly let a signed-out user through')

  const application = allApplications().find((candidate) => candidate.id === id)
  if (!application || !isSubmitted(application)) return problem(404, 'No such application')

  return then(reviewer, application)
}

/**
 * Stores the case as changed, on both sides, and answers with it as the queue lists it. A case going into review for
 * the first time is screened then.
 */
function storeCase(changed: StoredApplication) {
  const stored = storeApplication(changed.id, () => changed)
  if (!isSubmitted(stored)) throw new Error(`${changed.id} left the queue while being stored`)

  if (!reviewOf(changed.id).screening) storeScreening(changed.id, screened(stored, new Date().toISOString()))

  return queueItem(stored, reviewOf(changed.id))
}

/** Staff see the application without its owner's account, and its company as the register has it. */
function caseFile(application: StoredApplication): CaseFile {
  const shown = published(application)
  if (!isSubmitted(shown)) throw new Error(`${application.id} is open in the workspace but was never submitted`)

  const review = reviewOf(application.id)

  return {
    item: queueItem(shown, review),
    application: shown,
    checks: review.checks,
    register: registeredCompany(application.companyDetails.companyNumber),
    screening: review.screening,
    risk: riskAssessment(shown, review.screening, review.riskOverride),
    changes: changesSinceReview(shown, review),
    previous: review.previous,
    approvals: review.approvals ?? [],
    notes: review.notes ?? [],
    audit: auditOf(application.id),
  }
}

/** Logs what `by` did to the case at `at`, which is when the change itself was stored. */
const CHECKS_REFUSED: Record<Refusal, { status: number; title: string }> = {
  'not yours': { status: 403, title: 'Claim this case to verify and flag it' },
  decided: { status: 409, title: 'This case is decided' },
}

function recordChecks(reviewer: Me, application: StoredApplication, checks: FieldCheck[]) {
  const refusal = checksRefusal(application, reviewer.name)
  if (refusal) return problem(CHECKS_REFUSED[refusal].status, CHECKS_REFUSED[refusal].title)

  const unknown = unknownFields(application, checks)
  if (unknown.length) return problem(400, `No such field: ${unknown.join(', ')}`)

  storeChecks(application.id, withChecks(reviewOf(application.id).checks, checks))
  recordAudit({ application, by: reviewer.name, at: new Date().toISOString() }, checkEvents(application, checks))

  return caseFile(application)
}

function claim(reviewer: Me, application: StoredApplication) {
  const at = new Date().toISOString()
  const result = claimed(application, reviewer.name, at)
  if (result === 'decided') return problem(409, 'This case is decided')
  if (result === 'taken') return problem(409, 'Someone has already claimed this case')

  recordAudit({ application, by: reviewer.name, at: at }, [claimedEvent()])

  return storeCase(result)
}

const HIT_REFUSED: Record<HitRefusal, { status: number; title: string }> = {
  ...CHECKS_REFUSED,
  resolved: { status: 409, title: 'This hit is already resolved' },
}

function resolveHit(reviewer: Me, application: StoredApplication, hitId: string, resolution: ResolveHitRequest) {
  const { screening } = reviewOf(application.id)
  const hit = screening?.hits.find((candidate) => candidate.id === hitId)
  if (!screening || !hit) throw new Error(`${hitId} was looked up in a case that doesn’t have it`)

  const refusal = hitRefusal(application, reviewer.name, hit)
  if (refusal) return problem(HIT_REFUSED[refusal].status, HIT_REFUSED[refusal].title)

  const resolved = { ...resolution, by: reviewer.name, at: new Date().toISOString() }
  storeScreening(application.id, withResolution(screening, hitId, resolved))
  recordAudit({ application, by: reviewer.name, at: resolved.at }, [hitResolvedEvent(hit, resolution)])

  return caseFile(application)
}

const OVERRIDE_REFUSED: Record<OverrideRefusal, { status: number; title: string }> = {
  'not a lead': { status: 403, title: 'Only a compliance lead can override the rating' },
  decided: { status: 409, title: 'This case is decided' },
  'has an approval': { status: 409, title: 'The rating can’t change once the case has an approval' },
}

function overrideRisk(lead: Me, application: StoredApplication, override: OverrideRiskRequest) {
  if (!lead.title) throw new Error('staffOnly let a user without a staff title through')

  const review = reviewOf(application.id)
  const refusal = overrideRefusal(lead.title, application, review.approvals ?? [])
  if (refusal) return problem(OVERRIDE_REFUSED[refusal].status, OVERRIDE_REFUSED[refusal].title)

  const at = new Date().toISOString()
  const replaced = riskOf(application, review)
  storeRiskOverride(application.id, { ...override, by: lead.name, at })
  recordAudit({ application, by: lead.name, at: at }, [riskOverriddenEvent(replaced, override)])

  return caseFile(application)
}

const INFO_REQUEST_REFUSED: Record<InfoRequestRefusal, { status: number; title: string }> = {
  ...CHECKS_REFUSED,
  'sent back': { status: 409, title: 'This case is already waiting on the client' },
  'nothing flagged': { status: 422, title: 'Flag something for the client to do first' },
}

function requestInfo(reviewer: Me, application: StoredApplication, { note }: SendInfoRequest) {
  const { checks } = reviewOf(application.id)
  const refusal = infoRequestRefusal(application, reviewer.name, checks)
  if (refusal) return problem(INFO_REQUEST_REFUSED[refusal].status, INFO_REQUEST_REFUSED[refusal].title)

  const at = new Date().toISOString()
  const changed = sentBack(application, flaggedRequests(checks), note, at)
  storeApplication(application.id, () => changed)
  storeSentBack(application.id, published(application))

  recordAudit({ application, by: reviewer.name, at }, [infoRequestedEvent(application, withVerdict(checks, 'Flagged'))])

  return caseFile(changed)
}

const SENT_BACK = { status: 409, title: 'This case is waiting on the client' }

const APPROVAL_REFUSED: Record<ApprovalRefusal, { status: number; title: string }> = {
  ...CHECKS_REFUSED,
  'sent back': SENT_BACK,
  'not ready': { status: 422, title: 'Verify every section and resolve every hit first' },
  'no lead': { status: 403, title: 'One of the two approvals must come from a compliance lead' },
  'approved already': { status: 403, title: 'Someone else must give the second approval' },
}

function approve(me: Me, application: StoredApplication, { note }: ApproveRequest) {
  const approver = approverOf(me)
  const review = reviewOf(application.id)
  const approvals = review.approvals ?? []
  const gaps = approvalGaps(application, review.checks, review.screening)

  const refusal = approvalRefusal(application, approver, gaps, approvals)
  if (refusal) return problem(APPROVAL_REFUSED[refusal].status, APPROVAL_REFUSED[refusal].title)

  const at = new Date().toISOString()
  const given = [...approvals, { note, by: approver.name, title: approver.title, at }]
  const risk = riskOf(application, review)

  const needed = approvalsNeeded(risk)
  storeApprovals(application.id, given)
  recordAudit({ application, by: me.name, at: at }, [approvedEvent({ risk, given, needed })])
  if (given.length < needed) return caseFile(application)

  const changed = approved(application, at)
  storeApplication(application.id, () => changed)
  storeDecision(application.id, risk)

  return caseFile(changed)
}

const REJECTION_REFUSED: Record<RejectionRefusal, { status: number; title: string }> = {
  ...CHECKS_REFUSED,
  'sent back': SENT_BACK,
}

function reject(reviewer: Me, application: StoredApplication, { reason, message: explanation, note }: RejectRequest) {
  const refusal = rejectionRefusal(application, reviewer.name)
  if (refusal) return problem(REJECTION_REFUSED[refusal].status, REJECTION_REFUSED[refusal].title)

  const at = new Date().toISOString()
  const review = reviewOf(application.id)
  const changed = rejected(application, explanation, at)
  storeApplication(application.id, () => changed)
  storeDecision(application.id, riskOf(application, review))
  recordAudit({ application, by: reviewer.name, at: at }, [rejectedEvent(reason, note)])

  return caseFile(changed)
}

/** Any of the team may write on any case, decided or not: notes are for the team, never the client. */
function addNote(writer: Me, application: StoredApplication, text: string) {
  storeNote(application.id, { id: crypto.randomUUID(), by: writer.name, at: new Date().toISOString(), text })

  return caseFile(application)
}

const isReviewer = (name: string) => reviewers().some((reviewer) => reviewer.name === name)

function assign(lead: Me, application: StoredApplication, to: string) {
  if (!isLead(lead.title)) return problem(403, 'Only a compliance lead can assign cases')
  if (!isReviewer(to)) return problem(422, `${to} isn’t on the compliance team`)

  const at = new Date().toISOString()
  const result = assigned(application, to, at)
  if (result === 'decided') return problem(409, 'This case is decided')

  storeAssignment(application.id, { by: lead.name, at })
  recordAudit({ application, by: lead.name, at: at }, [assignedEvent(to)])

  return storeCase(result)
}

export const complianceHandlers = [
  // The overview's and the queue's critical data.
  route(endpoints.complianceQueue, async () => {
    await latency('critical')

    const refused = staffOnly()
    if (refused) return refused

    return allApplications()
      .map(published)
      .filter(isSubmitted)
      .map((application) => queueItem(application, reviewOf(application.id)))
      .sort(bySubmission)
  }),

  route(endpoints.complianceCase, async ({ id }) => {
    await latency('critical')

    return withCase(id, (_reviewer, application) => caseFile(application))
  }),

  routeWithBody(endpoints.checkFields, async ({ checks }, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => recordChecks(reviewer, application, checks))
  }),

  routeWithBody(endpoints.resolveHit, async (resolution, { id }) => {
    await latency()

    const review = reviewWithHit(id)
    if (!review) return staffOnly() ?? problem(404, 'No such screening hit')

    return withCase(review.applicationId, (reviewer, application) => resolveHit(reviewer, application, id, resolution))
  }),

  routeWithBody(endpoints.overrideRisk, async (override, { id }) => {
    await latency()

    return withCase(id, (lead, application) => overrideRisk(lead, application, override))
  }),

  routeWithBody(endpoints.requestInfo, async (body, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => requestInfo(reviewer, application, body))
  }),

  routeWithBody(endpoints.approveApplication, async (body, { id }) => {
    await latency()

    return withCase(id, (approver, application) => approve(approver, application, body))
  }),

  routeWithBody(endpoints.rejectApplication, async (body, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => reject(reviewer, application, body))
  }),

  routeWithBody(endpoints.addNote, async ({ text }, { id }) => {
    await latency()

    return withCase(id, (writer, application) => addNote(writer, application, text))
  }),

  route(endpoints.complianceAudit, async () => {
    await latency('critical')

    return staffOnly() ?? allAudit()
  }),

  route(endpoints.complianceReviewers, async () => {
    await latency()

    return staffOnly() ?? reviewers()
  }),

  route(endpoints.claimApplication, async ({ id }) => {
    await latency()

    return withCase(id, claim)
  }),

  routeWithBody(endpoints.assignApplication, async ({ reviewer }, { id }) => {
    await latency()

    return withCase(id, (lead, application) => assign(lead, application, reviewer))
  }),
]
