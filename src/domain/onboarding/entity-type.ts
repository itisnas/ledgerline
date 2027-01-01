import {
  SECTION_STATUS,
  BUSINESS_KIND,
  ENTITY_KIND,
  ENTITY_TYPE,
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
  private_limited_company: [],
  public_limited_company: [],
  llp_or_partnership: [],
  sole_trader: [],
  fintech: ['licenceType', 'regulator', 'licenceNumber', 'holdsClientMoney'],
  fund_or_holding_company: ['fundAdministrator', 'investorTypes'],
}

const FINTECH_KIND: Record<LicenceType, EntityKind> = {
  payment_institution: ENTITY_KIND.fintech_payment_institution,
  e_money_institution: ENTITY_KIND.fintech_e_money_institution,
  money_service_business: ENTITY_KIND.fintech_money_service_business,
}

/** How the dashboard's Type column names each kind. */
const TYPE_OF_BUSINESS: Record<BusinessKind, Entity['type']> = {
  private_limited_company: ENTITY_TYPE.company,
  public_limited_company: ENTITY_TYPE.company,
  llp_or_partnership: ENTITY_TYPE.llp,
  sole_trader: ENTITY_TYPE.sole_trader,
  fintech: ENTITY_TYPE.fintech,
  fund_or_holding_company: ENTITY_TYPE.fund,
}

/** The questions this business answers: what kind it is, then its follow-ups. */
function questionsFor(business: BusinessKind | undefined): Field[] {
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
  if (!answers.business) return SECTION_STATUS.not_started

  return entityTypeProblems(answers).length === 0 ? SECTION_STATUS.complete : SECTION_STATUS.in_progress
}

/** The chosen business, once every question it asks is answered. */
function completedBusiness(answers: EntityTypeAnswers) {
  return entityTypeStatus(answers) === SECTION_STATUS.complete ? answers.business : undefined
}

/** The full kind, e.g. "Fintech (EMI)", once the section is complete. */
export function completeKind(answers: EntityTypeAnswers): EntityKind | undefined {
  const business = completedBusiness(answers)
  if (business !== BUSINESS_KIND.fintech) return business

  return answers.licenceType && FINTECH_KIND[answers.licenceType]
}

/** The dashboard's Type, once the section is complete. */
export function completeEntityType(answers: EntityTypeAnswers): Entity['type'] {
  const business = completedBusiness(answers)

  return business && TYPE_OF_BUSINESS[business]
}

/**
 * The questions on screen whose answers differ from the saved ones. Only questions on screen count:
 * a licence dropped by switching away from Fintech is part of that one change, not four more.
 */
export function changedAnswers(on: EntityTypeAnswers, saved: EntityTypeAnswers): Field[] {
  return questionsFor(on.business).filter((field) => JSON.stringify(on[field]) !== JSON.stringify(saved[field]))
}
