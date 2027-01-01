import {
  REQUEST_STATUS,
  CheckVerdict,
  SectionName,
  type Application,
  type AuditAction,
  type FieldCheck,
  type FieldRef,
  type HitVerdict,
  type Person,
  type QueuedRequest,
  type RejectionCategory,
  type RiskRating,
  type ScreeningHit,
} from '@/contract'
import type { Decision } from '../banking/requests'
import { SECTION_LABEL } from '../onboarding/section-names'
import { plural } from '../names'
import { fieldName, fieldNameInSentence } from './field-names'
import { withVerdict } from './review'

/** What an action did, worded twice: for the Audit log page, and as a sentence for the case's own log. */
export type AuditEvent = { action: AuditAction; detail: string; summary: string }

/** A reviewer's or client's own words, quoted. */
const quoted = (words: string) => `“${words}”`

const joined = (parts: (string | undefined)[]) => parts.filter((part) => part !== undefined).join(' · ')

export const submittedEvent = (): AuditEvent => ({
  action: 'Submitted',
  detail: `${SectionName.options.length} of ${SectionName.options.length} sections`,
  summary: 'Submitted the application',
})

export const claimedEvent = (): AuditEvent => ({
  action: 'Claimed',
  detail: 'Moved to In review',
  summary: 'Claimed the application',
})

export const assignedEvent = (reviewer: string): AuditEvent => ({
  action: 'Assigned',
  detail: `To ${reviewer}`,
  summary: `Assigned the application to ${reviewer}`,
})

/** The fields of `section` among `refs`, in their order, each named. */
const namesIn = (application: Application, refs: FieldRef[], section: SectionName) =>
  refs
    .filter((ref) => ref.section === section)
    .map((ref) => fieldName(application, ref))
    .join(', ')

/** Each section `refs` touch, with the fields in it: "Company details · Legal name, Company number". */
const bySection = (application: Application, refs: FieldRef[]) =>
  SectionName.options
    .filter((section) => refs.some((ref) => ref.section === section))
    .map((section) => ({ label: SECTION_LABEL[section], names: namesIn(application, refs, section) }))

const VERDICT_ACTION = { Verified: 'Field verified', Flagged: 'Field flagged' } satisfies Record<
  CheckVerdict,
  AuditAction
>

/** One entry per section and verdict, verified first, so a run of checks reads as the reviewer worked. */
export function checkEvents(application: Application, checks: FieldCheck[]): AuditEvent[] {
  return CheckVerdict.options.flatMap((verdict) =>
    bySection(application, withVerdict(checks, verdict)).map(({ label, names }) => ({
      action: VERDICT_ACTION[verdict],
      detail: joined([label, names]),
      summary: `${verdict} ${names}`,
    })),
  )
}

export const hitResolvedEvent = (
  hit: ScreeningHit,
  { verdict, note }: { verdict: HitVerdict; note: string },
): AuditEvent => ({
  action: 'Hit resolved',
  detail: joined([hit.list, verdict.toLowerCase(), quoted(note)]),
  summary: `Resolved the ${hit.list} hit as a ${verdict.toLowerCase()}`,
})

export const riskOverriddenEvent = (
  from: RiskRating,
  { rating, reason }: { rating: RiskRating; reason: string },
): AuditEvent => ({
  action: 'Risk overridden',
  detail: joined([`${from} to ${rating}`, quoted(reason)]),
  summary: `Changed the risk rating to ${rating}`,
})

export function infoRequestedEvent(application: Application, requested: FieldRef[]): AuditEvent {
  const names = requested.map((ref) => fieldNameInSentence(application, ref)).join(', ')

  return {
    action: 'Information requested',
    detail: joined([plural(requested.length, 'item'), names]),
    summary: `Asked the client for ${plural(requested.length, 'item')}`,
  }
}

export function resubmittedEvent(application: Application, changes: FieldRef[]): AuditEvent {
  const changed = bySection(application, changes).flatMap(({ label, names }) => [label, names])

  return {
    action: 'Client resubmitted',
    detail: changes.length ? joined([`${plural(changes.length, 'field')} changed`, ...changed]) : 'Nothing changed',
    summary: 'Resubmitted the application',
  }
}

/** One approval and its note; a seeded one from before notes were kept has none. */
type GivenApproval = { by: Person; note?: string }

/** An approval of `needed`, the last of `given`. */
type ApprovalGiven = { risk: RiskRating; given: GivenApproval[]; needed: number }

/** Which approval this is, for a case that needs two. */
function approvalOfTwo(risk: RiskRating, given: GivenApproval[]) {
  const [first] = given
  if (given.length === 1) return `First approval (${risk} risk)`

  return joined([`Second approval (${risk} risk)`, `first by ${first.by.name}`])
}

export function approvedEvent({ risk, given, needed }: ApprovalGiven): AuditEvent {
  const note = given.at(-1)?.note
  const which = needed === 1 ? `${risk} risk` : approvalOfTwo(risk, given)
  const waiting = given.length < needed

  return {
    action: 'Approved',
    detail: joined([which, note && quoted(note)]),
    summary: waiting ? 'Gave the first of two approvals' : 'Approved the application',
  }
}

export const rejectedEvent = (category: RejectionCategory, note?: string): AuditEvent => ({
  action: 'Rejected',
  detail: joined([category, note && quoted(note)]),
  summary: 'Rejected the application',
})

/** A decision on a live entity's request, with what the client was told if it was turned down. */
export function requestDecidedEvent({ kind, name }: QueuedRequest, decision: Decision): AuditEvent {
  const request = `${kind} ${name}`
  if (decision.status === REQUEST_STATUS.active)
    return { action: 'Approved', detail: request, summary: `Approved ${request}` }

  return {
    action: 'Rejected',
    detail: joined([request, quoted(decision.rejectionReason)]),
    summary: `Rejected ${request}`,
  }
}
