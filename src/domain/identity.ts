import {
  IdentityAnswers,
  MAX_UPLOAD_BYTES,
  type ApplicationPerson,
  type Identity,
  type IdentityCheck,
  type IdentityDocument,
  type IdCheckStatus,
  type SectionStatus,
  type UploadedFile,
} from '@/contract'
import type { FieldProblem } from './field-problem'
import { FAILURE, pendingCheckFrom, type CheckOptions, type PendingCheck } from './id-checks'

/** Your identity check, with when it will finish while it is under way. */
export type TrackedIdentity = Identity & { pendingCheck?: PendingCheck }

export type IdentityField = 'document' | 'front' | 'back' | 'selfieAt'

/** Why it can't be changed or submitted now: it is being checked, or it already passed. */
export type IdentityRefusal = 'under way' | 'verified'

/** A new application's: nothing uploaded, nothing submitted. */
export const NO_IDENTITY: Identity = { check: 'Not submitted' }

/** What each document needs uploaded: a passport is its photo page only (canvas OnbS5Identity). */
const SIDES: Record<IdentityDocument, { front: string; back?: string }> = {
  Passport: { front: 'Upload your passport’s photo page' },
  'Driving licence': { front: 'Upload the front of your licence', back: 'Upload the back of your licence' },
  'National ID card': { front: 'Upload the front of your ID card', back: 'Upload the back of your ID card' },
}

/** Each check, and whether the answers can be changed and submitted from it. Every check must be listed. */
const OPEN_FROM: Record<IdentityCheck, true | IdentityRefusal> = {
  'Not submitted': true,
  Failed: true,
  Submitted: 'under way',
  Verified: 'verified',
}

/** How your card in People shows each check. */
const AS_ID_CHECK: Record<IdentityCheck, IdCheckStatus> = {
  'Not submitted': 'In progress',
  Submitted: 'In progress',
  Verified: 'Verified',
  Failed: 'Failed',
}

/** Checked by name, as the demo keeps no contents to sniff. */
export const UPLOAD_TYPES = ['.jpg', '.jpeg', '.png', '.pdf']

/** The answers alone, without where the check is. */
export const identityAnswersOf = ({ document, front, back, selfieAt }: Identity): IdentityAnswers => ({ document, front, back, selfieAt })

/** Nothing answered and nothing submitted: the check hasn't started. */
const isUntouched = (identity: Identity) =>
  identity.check === 'Not submitted' && Object.values(identityAnswersOf(identity)).every((answer) => answer === undefined)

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

/** Why a file can't be uploaded, or undefined when it can. */
export function uploadProblem(file: UploadedFile): string | undefined {
  const name = file.name.toLowerCase()
  if (!UPLOAD_TYPES.some((type) => name.endsWith(type))) return 'Upload a JPG, PNG or PDF'

  if (file.size > MAX_UPLOAD_BYTES) return 'Upload a file of 10 MB or less'

  return undefined
}

/** Each uploaded file that can't be kept, and why. */
export function uploadProblems(answers: IdentityAnswers): FieldProblem<IdentityField>[] {
  const sides: { field: IdentityField; file?: UploadedFile }[] = [
    { field: 'front', file: answers.front },
    { field: 'back', file: answers.back },
  ]

  return sides.flatMap(({ field, file }) => {
    const message = file && uploadProblem(file)

    return message ? [{ field, message }] : []
  })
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

/** A passport has no back to upload. */
export const needsBack = (document: IdentityDocument | undefined) => document !== undefined && SIDES[document].back !== undefined

/** Why the answers can't be changed or submitted now, or undefined when they can. */
export function identityRefusal(identity: Identity): IdentityRefusal | undefined {
  const open = OPEN_FROM[identity.check]
  if (open !== true) return open

  return undefined
}

/** The section's status: complete once the check passes. */
export function identityStatus(identity: Identity): SectionStatus {
  if (identity.check === 'Verified') return 'Complete'

  if (isUntouched(identity)) return 'Not started'

  return 'In progress'
}

/** New answers; the check stays as it was until they are submitted. The first answers start it, now. */
export function withIdentityAnswers(identity: TrackedIdentity, answers: IdentityAnswers, now: number): TrackedIdentity {
  const { check, checkProblem } = identity
  const checkChangedAt = identity.checkChangedAt ?? new Date(now).toISOString()

  return { ...applicableIdentity(answers), check, checkChangedAt, checkProblem }
}

/** Submitted now, ending ID_CHECK_SECONDS later (sooner at Fast speed) as Demo controls say. A last failure is cleared. */
export function submittedIdentity(identity: TrackedIdentity, options: CheckOptions): TrackedIdentity {
  const { checkProblem: _lastFailure, ...rest } = identity

  return {
    ...rest,
    check: 'Submitted',
    checkChangedAt: new Date(options.now).toISOString(),
    pendingCheck: pendingCheckFrom(options),
  }
}

export const isIdentityDue = (identity: TrackedIdentity, now: number) => identity.pendingCheck !== undefined && identity.pendingCheck.endsAt <= now

/** The check, finished if its time has come. */
export function settledIdentity(identity: TrackedIdentity, now: number): TrackedIdentity {
  const { pendingCheck, ...rest } = identity

  if (!pendingCheck || pendingCheck.endsAt > now) return identity

  const finished = { ...rest, check: pendingCheck.outcome, checkChangedAt: new Date(pendingCheck.endsAt).toISOString() }
  if (pendingCheck.outcome === 'Failed') return { ...finished, checkProblem: FAILURE }

  return finished
}

/** How your card in People shows your check: Not sent until you've started it. */
function yourIdCheck(identity: Identity): IdCheckStatus {
  if (isUntouched(identity)) return 'Not sent'

  return AS_ID_CHECK[identity.check]
}

/** Your card in People shows your own check, so the two can't disagree. */
export function withYourCheck(people: ApplicationPerson[], identity: Identity): ApplicationPerson[] {
  const idCheck = yourIdCheck(identity)

  return people.map((person) => {
    if (!person.isYou) return person

    return { ...person, idCheck, idCheckChangedAt: identity.checkChangedAt, idCheckProblem: identity.checkProblem }
  })
}
