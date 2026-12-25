import {
  EntityTypeAnswers,
  type BusinessKind,
  type Entity,
  type EntityKind,
  type LicenceType,
  type SectionStatus,
} from '@/contract'
import type { FieldProblem } from '../field-problem'

export type EntityTypeField = keyof EntityTypeAnswers
type Field = EntityTypeField

/** The extra questions each kind of business answers, beyond choosing it. */
const FOLLOW_UPS: Record<BusinessKind, Field[]> = {
  'Private limited company': [],
  'Public limited company': [],
  'LLP or partnership': [],
  'Sole trader': [],
  Fintech: ['licenceType', 'regulator', 'licenceNumber', 'holdsClientMoney'],
  'Fund or holding company': ['fundAdministrator', 'investorTypes'],
}

const FINTECH_KIND: Record<LicenceType, EntityKind> = {
  'Payment institution (PSP)': 'Fintech (PSP)',
  'E-money institution (EMI)': 'Fintech (EMI)',
  'Money service business (MSB)': 'Fintech (MSB)',
}

/** How the dashboard's Type column names each kind. */
const ENTITY_TYPE: Record<BusinessKind, Entity['type']> = {
  'Private limited company': 'Company',
  'Public limited company': 'Company',
  'LLP or partnership': 'LLP',
  'Sole trader': 'Sole trader',
  Fintech: 'Fintech',
  'Fund or holding company': 'Fund',
}

/** The questions this business answers: what kind it is, then its follow-ups. */
export function questionsFor(business: BusinessKind | undefined): Field[] {
  return business ? ['business', ...FOLLOW_UPS[business]] : ['business']
}

function isAnswered(value: EntityTypeAnswers[Field]) {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0

  return value !== undefined
}

/** Only the answers that apply to the chosen business: switching away from Fintech drops its licence. */
export function applicableAnswers(answers: EntityTypeAnswers): EntityTypeAnswers {
  const kept = questionsFor(answers.business).filter((field) => isAnswered(answers[field]))

  return Object.fromEntries(kept.map((field) => [field, answers[field]]))
}

const UNANSWERED: Record<Field, string> = {
  business: 'Choose what kind of business this is',
  licenceType: 'Choose your licence type',
  regulator: 'Choose who regulates you',
  licenceNumber: 'Enter your licence or firm reference number',
  holdsClientMoney: 'Say whether you hold client money',
  fundAdministrator: 'Enter who administers the fund',
  investorTypes: 'Choose who invests in the fund',
}

/** The questions this business asks that are still unanswered. */
export function entityTypeProblems(answers: EntityTypeAnswers): FieldProblem<Field>[] {
  const unanswered = questionsFor(answers.business).filter((field) => !isAnswered(answers[field]))

  return unanswered.map((field) => ({ field, message: UNANSWERED[field] }))
}

export function entityTypeStatus(answers: EntityTypeAnswers): SectionStatus {
  if (!answers.business) return 'Not started'

  return entityTypeProblems(answers).length === 0 ? 'Complete' : 'In progress'
}

/** The chosen business, once every question it asks is answered. */
function completedBusiness(answers: EntityTypeAnswers) {
  return entityTypeStatus(answers) === 'Complete' ? answers.business : undefined
}

/** The full kind, e.g. "Fintech (EMI)", once the section is complete. */
export function completeKind(answers: EntityTypeAnswers): EntityKind | undefined {
  const business = completedBusiness(answers)
  if (business !== 'Fintech') return business

  return answers.licenceType && FINTECH_KIND[answers.licenceType]
}

/** The dashboard's Type, once the section is complete. */
export function completeEntityType(answers: EntityTypeAnswers): Entity['type'] {
  const business = completedBusiness(answers)

  return business && ENTITY_TYPE[business]
}

/**
 * The questions on screen whose answers differ from the saved ones. Only questions on screen count:
 * a licence dropped by switching away from Fintech is part of that one change, not four more.
 */
export function changedAnswers(on: EntityTypeAnswers, saved: EntityTypeAnswers): Field[] {
  return questionsFor(on.business).filter((field) => JSON.stringify(on[field]) !== JSON.stringify(saved[field]))
}
