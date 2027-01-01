import type { z } from 'zod'
import {
  IDENTITY_CHECK,
  ID_CHECK_STATUS,
  SECTION_STATUS,
  Identity,
  IdentityAnswers,
  type ApplicationPerson,
  type IdentityCheck,
  type IdentityDocument,
  type IdCheckStatus,
  type SectionStatus,
} from '@/contract'
import type { FieldProblem } from '../field-problem'
import { FAILURE, FINDINGS, PendingCheck, pendingCheckFrom, type CheckOptions } from './id-checks'
import { fileProblems } from './uploads'

/** Your identity check, with when it will finish while it is under way. */
export const TrackedIdentity = Identity.extend({ pendingCheck: PendingCheck.optional() })
export type TrackedIdentity = z.infer<typeof TrackedIdentity>

export type IdentityField = 'document' | 'front' | 'back' | 'selfieAt'

/** Why it can't be changed or submitted now: it is being checked, or it already passed. */
export type IdentityRefusal = 'under way' | 'verified'

/** A new application's: nothing uploaded, nothing submitted. */
export const NO_IDENTITY: Identity = { check: IDENTITY_CHECK.not_submitted }

/** What each document needs uploaded: a passport is its photo page only (canvas OnbS5Identity). */
const SIDES: Record<IdentityDocument, { front: string; back?: string }> = {
  passport: { front: 'Upload your passport’s photo page' },
  driving_licence: { front: 'Upload the front of your licence', back: 'Upload the back of your licence' },
  national_id_card: { front: 'Upload the front of your ID card', back: 'Upload the back of your ID card' },
}

/** Each check, and whether the answers can be changed and submitted from it. Every check must be listed. */
const OPEN_FROM: Record<IdentityCheck, true | IdentityRefusal> = {
  not_submitted: true,
  failed: true,
  submitted: 'under way',
  verified: 'verified',
}

/** How your card in People shows each check. */
const AS_ID_CHECK: Record<IdentityCheck, IdCheckStatus> = {
  not_submitted: ID_CHECK_STATUS.in_progress,
  submitted: ID_CHECK_STATUS.in_progress,
  verified: ID_CHECK_STATUS.verified,
  failed: ID_CHECK_STATUS.failed,
}

/** The answers alone, without where the check is. */
export const identityAnswersOf = ({ document, front, back, selfieAt }: Identity): IdentityAnswers => ({
  document,
  front,
  back,
  selfieAt,
})

/** Nothing answered and nothing submitted: the check hasn't started. */
const isUntouched = (identity: Identity) =>
  identity.check === IDENTITY_CHECK.not_submitted &&
  Object.values(identityAnswersOf(identity)).every((answer) => answer === undefined)

/** A passport has no back to upload. */
export const needsBack = (document: IdentityDocument | undefined) =>
  document !== undefined && SIDES[document].back !== undefined

/** The answers that are kept: a passport has no back. */
export function applicableIdentity(answers: IdentityAnswers): IdentityAnswers {
  const kept = IdentityAnswers.parse(answers)
  if (kept.document && !needsBack(kept.document)) delete kept.back

  return kept
}

/** The answers on screen that differ from the saved ones. */
export function changedIdentity(on: IdentityAnswers, saved: IdentityAnswers): IdentityField[] {
  return IdentityAnswers.keyof().options.filter((field) => JSON.stringify(on[field]) !== JSON.stringify(saved[field]))
}

/** Each uploaded file that can't be kept, and why. */
export function uploadProblems(answers: IdentityAnswers): FieldProblem<IdentityField>[] {
  return fileProblems<IdentityField>([
    { field: 'front', file: answers.front },
    { field: 'back', file: answers.back },
  ])
}

/** What the answers still need before they can be submitted. */
export function identityProblems(answers: IdentityAnswers): FieldProblem<IdentityField>[] {
  if (!answers.document) return [{ field: 'document', message: 'Choose your ID document' }]

  const sides = SIDES[answers.document]
  const problems: FieldProblem<IdentityField>[] = []
  if (!answers.front) problems.push({ field: 'front', message: sides.front })
  if (sides.back && !answers.back) problems.push({ field: 'back', message: sides.back })
  if (!answers.selfieAt) problems.push({ field: 'selfieAt', message: 'Take your selfie' })

  return problems
}

/** Why the answers can't be changed or submitted now, or undefined when they can. */
export function identityRefusal(identity: Identity): IdentityRefusal | undefined {
  const open = OPEN_FROM[identity.check]
  if (open !== true) return open

  return undefined
}

/** The section's status: complete once the check passes. */
export function identityStatus(identity: Identity): SectionStatus {
  if (identity.check === IDENTITY_CHECK.verified) return SECTION_STATUS.complete

  if (isUntouched(identity)) return SECTION_STATUS.not_started

  return SECTION_STATUS.in_progress
}

/** New answers; the check stays as it was until they are submitted. The first answers start it, now. */
export function withIdentityAnswers(identity: TrackedIdentity, answers: IdentityAnswers, now: number): TrackedIdentity {
  const { check, checkProblem, liveness, documentExpiresOn } = identity
  const checkChangedAt = identity.checkChangedAt ?? new Date(now).toISOString()

  return { ...applicableIdentity(answers), check, checkChangedAt, checkProblem, liveness, documentExpiresOn }
}

/**
 * Submitted now, ending ID_CHECK_SECONDS later (sooner at Fast speed) as Demo controls say. What the last check found
 * is cleared.
 */
export function submittedIdentity(identity: TrackedIdentity, options: CheckOptions): TrackedIdentity {
  const { checkProblem: _lastFailure, liveness: _lastLiveness, documentExpiresOn: _lastExpiry, ...rest } = identity

  return {
    ...rest,
    check: IDENTITY_CHECK.submitted,
    checkChangedAt: new Date(options.now).toISOString(),
    pendingCheck: pendingCheckFrom(options),
  }
}

export const isIdentityDue = (identity: TrackedIdentity, now: number) =>
  identity.pendingCheck !== undefined && identity.pendingCheck.endsAt <= now

/** The check, finished, and what it found, if its time has come. */
export function settledIdentity(identity: TrackedIdentity, now: number): TrackedIdentity {
  const { pendingCheck, ...rest } = identity

  if (!pendingCheck || pendingCheck.endsAt > now) return identity

  const finished = {
    ...rest,
    ...FINDINGS[pendingCheck.outcome],
    check: pendingCheck.outcome,
    checkChangedAt: new Date(pendingCheck.endsAt).toISOString(),
  }
  if (pendingCheck.outcome === ID_CHECK_STATUS.failed) return { ...finished, checkProblem: FAILURE }

  return finished
}

/** How your card in People shows your check: Not sent until you've started it. */
function yourIdCheck(identity: Identity): IdCheckStatus {
  if (isUntouched(identity)) return ID_CHECK_STATUS.not_sent

  return AS_ID_CHECK[identity.check]
}

/** Your card in People shows your own check, so the two can't disagree. */
export function withYourCheck(people: ApplicationPerson[], identity: Identity): ApplicationPerson[] {
  const idCheck = yourIdCheck(identity)

  return people.map((person) => {
    if (!person.isYou) return person

    const { checkChangedAt, checkProblem, liveness, documentExpiresOn } = identity

    return {
      ...person,
      idCheck,
      idCheckChangedAt: checkChangedAt,
      idCheckProblem: checkProblem,
      liveness,
      documentExpiresOn,
    }
  })
}
