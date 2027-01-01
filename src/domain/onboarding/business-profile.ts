import { SECTION_STATUS, BusinessProfileAnswers, type SectionStatus } from '@/contract'
import type { FieldProblem } from '../field-problem'

export type BusinessProfileField = keyof BusinessProfileAnswers

type Check = { field: BusinessProfileField; message: string; fails: (answers: BusinessProfileAnswers) => boolean }

const isEmpty = (value: string | readonly string[] | undefined) => value === undefined || value.length === 0

/** Every rule the section's answers must meet, in the order the page asks them. Every question needs an answer. */
const CHECKS: Check[] = [
  { field: 'description', message: 'Describe what the business does', fails: (a) => isEmpty(a.description?.trim()) },
  { field: 'industry', message: 'Choose the industry the business is in', fails: (a) => !a.industry },
  {
    field: 'fundsSource',
    message: 'Choose where the business’s money mainly comes from',
    fails: (a) => !a.fundsSource,
  },
  { field: 'countries', message: 'Add the countries you’ll pay or get paid from', fails: (a) => isEmpty(a.countries) },
  { field: 'currencies', message: 'Add the currencies you’ll use', fails: (a) => isEmpty(a.currencies) },
  { field: 'monthlyVolume', message: 'Choose how much you expect to move each month', fails: (a) => !a.monthlyVolume },
  {
    field: 'paymentsPerMonth',
    message: 'Choose how many payments you expect each month',
    fails: (a) => !a.paymentsPerMonth,
  },
  { field: 'purposes', message: 'Choose what you’ll use Ledgerline for', fails: (a) => isEmpty(a.purposes) },
]

/** What the answers still need before the section is complete. */
export function businessProfileProblems(answers: BusinessProfileAnswers): FieldProblem<BusinessProfileField>[] {
  return CHECKS.filter((check) => check.fails(answers)).map(({ field, message }) => ({ field, message }))
}

/** The answers as they are kept: questions left blank, or with nothing chosen, are dropped. */
export function applicableBusinessProfile(answers: BusinessProfileAnswers): BusinessProfileAnswers {
  const answered = Object.entries(answers).filter(
    ([, value]) => !isEmpty(typeof value === 'string' ? value.trim() : value),
  )

  return BusinessProfileAnswers.parse(Object.fromEntries(answered))
}

export function businessProfileStatus(answers: BusinessProfileAnswers): SectionStatus {
  if (Object.keys(applicableBusinessProfile(answers)).length === 0) return SECTION_STATUS.not_started

  return businessProfileProblems(answers).length === 0 ? SECTION_STATUS.complete : SECTION_STATUS.in_progress
}

/**
 * The questions whose answers differ from the saved ones. A list differs in its items or their order, since order is
 * kept.
 */
export function changedBusinessProfile(
  on: BusinessProfileAnswers,
  saved: BusinessProfileAnswers,
): BusinessProfileField[] {
  return BusinessProfileAnswers.keyof().options.filter(
    (field) => String(on[field] ?? '') !== String(saved[field] ?? ''),
  )
}
