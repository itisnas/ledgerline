import { z } from 'zod'
import {
  ID_CHECK_STATUS,
  ApplicationPerson,
  ID_CHECK_SECONDS,
  type CheckFindings,
  type IdCheckOutcome,
  IdCheckStatus,
  type PersonDetails,
  type TimeSpeed,
} from '@/contract'
import { applicablePerson, type PersonField } from './people'
import { TIME_SCALE } from '../demo/time-speed'

/** An ID check whose link has been sent: when the person finishes it, and how it ends. */
export const PendingCheck = z.object({ endsAt: z.number(), outcome: IdCheckStatus.extract(['verified', 'failed']) })
export type PendingCheck = z.infer<typeof PendingCheck>

/** A person whose ID check may be under way. */
export const TrackedPerson = ApplicationPerson.extend({ pendingCheck: PendingCheck.optional() })
export type TrackedPerson = z.infer<typeof TrackedPerson>

/** Why a link can't be sent: you verify yourself in Section 5, and a check under way or passed needs no other. */
export type SendRefusal = 'yourself' | 'under way' | 'verified'

/** The statuses a link can be sent from: never sent, still waiting, or failed and worth another try. */
export type SendableStatus = 'not_sent' | 'link_sent' | 'failed'

const SENDABLE: Record<SendableStatus, true> = { not_sent: true, link_sent: true, failed: true }

/**
 * Each status, and whether a link can be sent from it. Every status must be listed, so a new one needs a decision here.
 */
const SEND_FROM: Record<IdCheckStatus, true | SendRefusal> = {
  ...SENDABLE,
  in_progress: 'under way',
  verified: 'verified',
}

/** How a check ends, as Demo controls set it. */
const OUTCOME: Record<IdCheckOutcome, PendingCheck['outcome']> = {
  pass: ID_CHECK_STATUS.verified,
  fail: ID_CHECK_STATUS.failed,
}

/** Why a failed check failed. The demo has one reason. */
export const FAILURE = 'Photo didn’t match the ID'

/** The demo's findings are the same for every check that ends the same way (canvas CmpPeople). */
export const FINDINGS: Record<PendingCheck['outcome'], CheckFindings> = {
  verified: { liveness: 0.97, documentExpiresOn: '2031-03-14' },
  failed: { liveness: 0.41 },
}

/**
 * What an ID check checks, and where its link goes: changing any of these needs a new check. Roles and shares don't.
 */
const CHECKED_DETAILS: PersonField[] = ['firstName', 'lastName', 'dateOfBirth', 'nationality', 'email']

/** When a check starts, how fast Demo controls run time, and how they say it ends. */
export type CheckOptions = { now: number; speed: TimeSpeed; outcome: IdCheckOutcome }

/** A check started now: it ends ID_CHECK_SECONDS later (sooner at Fast speed), as Demo controls say. */
export function pendingCheckFrom({ now, speed, outcome }: CheckOptions): PendingCheck {
  return { endsAt: now + (ID_CHECK_SECONDS * 1000) / TIME_SCALE[speed], outcome: OUTCOME[outcome] }
}

/** Someone added by the client: never you (you're on it from the start), and with no check yet. */
export function newPerson(id: string, details: PersonDetails): TrackedPerson {
  return { ...applicablePerson(details), id, version: 1, isYou: false, idCheck: ID_CHECK_STATUS.not_sent }
}

/** New details. The check stays, unless what it checked changed; then it starts again, Not sent. */
export function withNewDetails(person: TrackedPerson, details: PersonDetails): TrackedPerson {
  const updated = applicablePerson(details)
  const { id, version, isYou, idCheck, idCheckChangedAt, idCheckProblem, liveness, documentExpiresOn, pendingCheck } =
    person

  const checkedChanged = CHECKED_DETAILS.some((field) => updated[field] !== person[field])
  if (checkedChanged) return { ...updated, id, version, isYou, idCheck: ID_CHECK_STATUS.not_sent }

  return {
    ...updated,
    id,
    version,
    isYou,
    idCheck,
    idCheckChangedAt,
    idCheckProblem,
    liveness,
    documentExpiresOn,
    pendingCheck,
  }
}

/** You can't take yourself off the application. */
export const canRemove = (person: ApplicationPerson) => !person.isYou

/** Why a link can't be sent to them now, or undefined when it can. You verify yourself in Identity instead. */
function sendRefusal(person: ApplicationPerson): SendRefusal | undefined {
  if (person.isYou) return 'yourself'

  const allowed = SEND_FROM[person.idCheck]
  if (allowed !== true) return allowed

  return undefined
}

/** Whether a link can go to them now. Narrows their status, so the page can label the button for it. */
export function canSendIdCheck(person: ApplicationPerson): person is ApplicationPerson & { idCheck: SendableStatus } {
  return sendRefusal(person) === undefined
}

/**
 * The link sent: Link sent now, ending ID_CHECK_SECONDS later (sooner at Fast speed) as Demo controls say. What the
 * last check found is cleared.
 */
export function sendIdCheck(person: TrackedPerson, options: CheckOptions): TrackedPerson | SendRefusal {
  const refusal = sendRefusal(person)
  if (refusal) return refusal

  const { idCheckProblem: _lastFailure, liveness: _lastLiveness, documentExpiresOn: _lastExpiry, ...rest } = person

  return {
    ...rest,
    idCheck: ID_CHECK_STATUS.link_sent,
    idCheckChangedAt: new Date(options.now).toISOString(),
    pendingCheck: pendingCheckFrom(options),
  }
}

export const isCheckDue = (person: TrackedPerson, now: number) =>
  person.pendingCheck !== undefined && person.pendingCheck.endsAt <= now

/** The person, with their check finished, and what it found, if its time has come. */
export function settleIdCheck(person: TrackedPerson, now: number): TrackedPerson {
  const { pendingCheck, ...rest } = person

  if (!pendingCheck || pendingCheck.endsAt > now) return person

  const finished = {
    ...rest,
    ...FINDINGS[pendingCheck.outcome],
    idCheck: pendingCheck.outcome,
    idCheckChangedAt: new Date(pendingCheck.endsAt).toISOString(),
  }
  if (pendingCheck.outcome === ID_CHECK_STATUS.failed) return { ...finished, idCheckProblem: FAILURE }

  return finished
}
