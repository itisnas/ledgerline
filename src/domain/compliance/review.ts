import type { Application, CheckVerdict, FieldCheck, FieldRef, ReviewState, SectionName, QueueItem } from '@/contract'
import { isOpen } from '../onboarding/applications'
import { documentChecklist } from '../onboarding/documents'
import { LABELS } from './field-names'

/** The checks that gave `verdict`, e.g. the flags a request for information asks about. */
export const withVerdict = (checks: FieldCheck[], verdict: CheckVerdict) =>
  checks.filter((check) => check.verdict === verdict)

/** The kind, then whichever follow-up answers it asked for. */
const entityTypeFields = ({ entityType }: Application) =>
  Object.keys(LABELS['Entity type']).filter((field) => field === 'kind' || Object.hasOwn(entityType, field))

const PERSON_FIELDS = ['details', ...Object.keys(LABELS.People)]

const peopleFields = ({ people }: Application) =>
  people.flatMap((person) => PERSON_FIELDS.map((field) => `${person.id}.${field}`))

const FIELDS: Record<SectionName, (application: Application) => string[]> = {
  'Entity type': entityTypeFields,
  'Company details': () => Object.keys(LABELS['Company details']),
  'Business profile': () => Object.keys(LABELS['Business profile']),
  People: peopleFields,
  'Verify your identity': () => Object.keys(LABELS['Verify your identity']),
  Documents: ({ kind }) => documentChecklist(kind),
  'Declarations and review': () => Object.keys(LABELS['Declarations and review']),
}

/**
 * What a reviewer checks in one of the client's sections, by key: an answer's name, or a person's id and detail
 * ("andrew.dateOfBirth").
 */
export const reviewFields = (application: Application, section: SectionName) => FIELDS[section](application)

/** What decides who may work on a case: how far it is, and who holds it. */
export type HeldCase = Pick<QueueItem, 'status' | 'reviewer'>

/** Why a reviewer may not check a case's fields: it's someone else's, or nobody's yet, or it's decided. */
export type Refusal = 'not yours' | 'decided'

export const sameField = (check: FieldRef, other: FieldRef) =>
  check.section === other.section && check.field === other.field

/** The checks as they stand after `changes`: a field's new check replaces its old one. */
export function withChecks(checks: FieldCheck[], changes: FieldCheck[]) {
  const unchanged = checks.filter((check) => !changes.some((change) => sameField(check, change)))

  return [...unchanged, ...changes]
}

/** The checks with refused `changes` taken back: each changed field as it was `before` them, every other one kept. */
export function undoChecks(checks: FieldCheck[], changes: FieldCheck[], before: FieldCheck[]) {
  const changed = (check: FieldCheck) => changes.some((change) => sameField(check, change))

  return [...checks.filter((check) => !changed(check)), ...before.filter(changed)]
}

/** The field's check, if the reviewer has made one. */
export const checkOf = (checks: FieldCheck[], section: SectionName, field: string) =>
  checks.find((check) => sameField(check, { section, field }))

/**
 * Verified once every field is; Needs information as soon as one is flagged (spec: review workspace). A section with
 * nothing in it is never Verified, so it can't count toward approval.
 */
export function sectionReview(application: Application, section: SectionName, checks: FieldCheck[]): ReviewState {
  const fields = reviewFields(application, section)
  const own = fields.flatMap((field) => checkOf(checks, section, field) ?? [])
  if (own.some((check) => check.verdict === 'Flagged')) return 'Needs information'
  if (fields.length && own.length === fields.length) return 'Verified'

  return 'Not reviewed'
}

/** The fields `checks` name that their section doesn't have. */
export const unknownFields = (application: Application, checks: FieldCheck[]) =>
  checks.filter((check) => !reviewFields(application, check.section).includes(check.field)).map((check) => check.field)

/** Only the reviewer who holds an open case verifies and flags it (spec: claim it to verify, flag and decide). */
export function checksRefusal(held: HeldCase, userId: string): Refusal | undefined {
  if (!isOpen(held)) return 'decided'
  if (held.reviewer?.id !== userId) return 'not yours'

  return undefined
}
