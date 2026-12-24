import type { Application, CheckVerdict, FieldCheck, FieldRef, ReviewState, SectionName } from '@/contract'
import { isOpen } from '../onboarding/applications'
import { documentChecklist } from '../onboarding/documents'

/** The checks that gave `verdict`, e.g. the flags a request for information asks about. */
export const withVerdict = (checks: FieldCheck[], verdict: CheckVerdict) =>
  checks.filter((check) => check.verdict === verdict)

const ENTITY_TYPE_ANSWERS = [
  'licenceType',
  'regulator',
  'licenceNumber',
  'holdsClientMoney',
  'fundAdministrator',
  'investorTypes',
]

/** The kind, then whichever follow-up answers it asked for. */
const entityTypeFields = ({ entityType }: Application) => [
  'kind',
  ...ENTITY_TYPE_ANSWERS.filter((answer) => Object.hasOwn(entityType, answer)),
]

const COMPANY_FIELDS = [
  'legalName',
  'companyNumber',
  'incorporatedOn',
  'registeredAddress',
  'tradingName',
  'website',
  'phone',
]

const PROFILE_FIELDS = ['description', 'industry', 'fundsSource', 'monthlyVolume', 'paymentsPerMonth', 'countries']

const PERSON_FIELDS = ['details', 'dateOfBirth', 'nationality', 'idCheck']

const peopleFields = ({ people }: Application) =>
  people.flatMap((person) => PERSON_FIELDS.map((field) => `${person.id}.${field}`))

const FIELDS: Record<SectionName, (application: Application) => string[]> = {
  'Entity type': entityTypeFields,
  'Company details': () => COMPANY_FIELDS,
  'Business profile': () => PROFILE_FIELDS,
  People: peopleFields,
  'Verify your identity': () => ['document', 'check'],
  Documents: ({ kind }) => documentChecklist(kind),
  'Declarations and review': () => ['accurate', 'authorised', 'notPoliticallyExposed'],
}

/**
 * What a reviewer checks in one of the client's sections, by key: an answer's name, or a person's id and detail
 * ("andrew.dateOfBirth").
 */
export const reviewFields = (application: Application, section: SectionName) => FIELDS[section](application)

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
export function checksRefusal(application: Application, reviewer: string): Refusal | undefined {
  if (!isOpen(application)) return 'decided'
  if (application.reviewer !== reviewer) return 'not yours'

  return undefined
}
