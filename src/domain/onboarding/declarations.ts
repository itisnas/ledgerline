import { SECTION_STATUS, Declaration, DeclarationsAnswers, type SectionStatus } from '@/contract'

/** A new application's: nothing confirmed yet. */
export const NO_DECLARATIONS: DeclarationsAnswers = {}

/** All three confirmed, as on an application that has been submitted. */
export const ALL_DECLARED: DeclarationsAnswers = { accurate: true, authorised: true, notPoliticallyExposed: true }

/** Only what the contract knows, so nothing else is stored. */
export const applicableDeclarations = (answers: DeclarationsAnswers): DeclarationsAnswers =>
  DeclarationsAnswers.parse(answers)

/** Complete once all three are confirmed. */
export function declarationsStatus(answers: DeclarationsAnswers): SectionStatus {
  const confirmed = Declaration.options.filter((declaration) => answers[declaration]).length

  if (confirmed === 0) return SECTION_STATUS.not_started
  if (confirmed < Declaration.options.length) return SECTION_STATUS.in_progress

  return SECTION_STATUS.complete
}

/** The declarations whose answer differs between the two. */
export const changedDeclarations = (on: DeclarationsAnswers, saved: DeclarationsAnswers) =>
  Declaration.options.filter((declaration) => Boolean(on[declaration]) !== Boolean(saved[declaration]))
