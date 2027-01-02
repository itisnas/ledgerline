import { PROBLEM_CODE, type FieldCheck, type Me, type OverrideRiskRequest, type ResolveHitRequest } from '@/contract'
import { assigned, claimed, isLead } from '@/domain/compliance/assignment'
import {
  assignedEvent,
  checkEvents,
  claimedEvent,
  hitResolvedEvent,
  riskOverriddenEvent,
} from '@/domain/compliance/audit'
import { riskOf } from '@/domain/compliance/queue'
import { checksRefusal, unknownFields, withChecks } from '@/domain/compliance/review'
import { overrideRefusal, type OverrideRefusal } from '@/domain/compliance/risk'
import { hitRefusal, withResolution, type HitRefusal } from '@/domain/compliance/screening'
import { personOf } from '@/domain/names'
import type { WordedCode } from '../problems'
import { problem } from '../responses'
import { recordAudit } from '../store/audit'
import type { StoredApplication } from '../store/db'
import {
  reviewOf,
  storeAssignment,
  storeChecks,
  storeNote,
  storeReviewer,
  storeRiskOverride,
  storeScreening,
} from '../store/reviews'
import { reviewers } from '../store/users'
import { caseFile, CHECKS_REFUSED, itemOf, storeCase } from './case-file'

export function recordChecks(reviewer: Me, application: StoredApplication, checks: FieldCheck[]) {
  const refusal = checksRefusal(itemOf(application), reviewer.id)
  if (refusal) return problem(CHECKS_REFUSED[refusal])

  const unknown = unknownFields(application, checks)
  if (unknown.length) return problem(PROBLEM_CODE.unknown_field, { detail: unknown.join(', ') })

  storeChecks(application.id, withChecks(reviewOf(application.id).checks, checks))
  recordAudit({ application, by: reviewer, at: new Date().toISOString() }, checkEvents(application, checks))

  return caseFile(application)
}

export function claim(reviewer: Me, application: StoredApplication) {
  const at = new Date().toISOString()
  const result = claimed(application, reviewer.name, at)
  if (result === 'decided') return problem(PROBLEM_CODE.case_decided)
  if (result === 'taken') return problem(PROBLEM_CODE.case_already_claimed)

  storeReviewer(application.id, personOf(reviewer))
  recordAudit({ application, by: reviewer, at }, [claimedEvent()])

  return storeCase(result)
}

const HIT_REFUSED = {
  ...CHECKS_REFUSED,
  resolved: PROBLEM_CODE.screening_hit_resolved,
} satisfies Record<HitRefusal, WordedCode>

export function resolveHit(reviewer: Me, application: StoredApplication, hitId: string, resolution: ResolveHitRequest) {
  const { screening } = reviewOf(application.id)
  const hit = screening?.hits.find((candidate) => candidate.id === hitId)
  if (!screening || !hit) throw new Error(`${hitId} was looked up in a case that doesn’t have it`)

  const refusal = hitRefusal(itemOf(application), reviewer.id, hit)
  if (refusal) return problem(HIT_REFUSED[refusal])

  const resolved = { ...resolution, by: personOf(reviewer), at: new Date().toISOString() }
  storeScreening(application.id, withResolution(screening, hitId, resolved))
  recordAudit({ application, by: reviewer, at: resolved.at }, [hitResolvedEvent(hit, resolution)])

  return caseFile(application)
}

const OVERRIDE_REFUSED = {
  'not a lead': PROBLEM_CODE.override_needs_lead,
  decided: PROBLEM_CODE.case_decided,
  'has an approval': PROBLEM_CODE.case_has_approval,
} satisfies Record<OverrideRefusal, WordedCode>

export function overrideRisk(lead: Me, application: StoredApplication, override: OverrideRiskRequest) {
  if (!lead.title) throw new Error('withStaff let a user without a staff title through')

  const review = reviewOf(application.id)
  const refusal = overrideRefusal(lead.title, application, review.approvals ?? [])
  if (refusal) return problem(OVERRIDE_REFUSED[refusal])

  const at = new Date().toISOString()
  const replaced = riskOf(application, review)
  storeRiskOverride(application.id, { ...override, by: personOf(lead), at })
  recordAudit({ application, by: lead, at }, [riskOverriddenEvent(replaced, override)])

  return caseFile(application)
}

/** Any of the team may write on any case, decided or not: notes are for the team, never the client. */
export function addNote(writer: Me, application: StoredApplication, text: string) {
  storeNote(application.id, { id: crypto.randomUUID(), by: personOf(writer), at: new Date().toISOString(), text })

  return caseFile(application)
}

export function assign(lead: Me, application: StoredApplication, reviewerId: string) {
  if (!isLead(lead.title)) return problem(PROBLEM_CODE.assign_needs_lead)

  const to = reviewers().find(({ id }) => id === reviewerId)
  if (!to) return problem(PROBLEM_CODE.not_a_reviewer)

  const at = new Date().toISOString()
  const result = assigned(application, to.name, at)
  if (result === 'decided') return problem(PROBLEM_CODE.case_decided)

  storeReviewer(application.id, personOf(to))
  storeAssignment(application.id, { by: personOf(lead), at })
  recordAudit({ application, by: lead, at }, [assignedEvent(to.name)])

  return storeCase(result)
}
