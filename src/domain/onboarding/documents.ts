import { DocumentsAnswers, type DocumentField, type EntityKind, type SectionStatus } from '@/contract'
import type { FieldProblem } from '../field-problem'
import { fileProblems } from './uploads'

/** A new application's: nothing uploaded. */
export const NO_DOCUMENTS: DocumentsAnswers = {}

/** What every business uploads (spec: Documents). */
const COMPANY: DocumentField[] = ['incorporation', 'proofOfAddress', 'ownershipChart', 'bankStatement']

/** A fintech also shows its regulator's licence. */
const FINTECH: DocumentField[] = [...COMPANY, 'regulatoryLicence']

/** The checklist for each entity type. Every type must be listed. */
const CHECKLIST: Record<EntityKind, DocumentField[]> = {
  'Private limited company': COMPANY,
  'Public limited company': COMPANY,
  'LLP or partnership': COMPANY,
  'Sole trader': COMPANY,
  'Fintech (PSP)': FINTECH,
  'Fintech (EMI)': FINTECH,
  'Fintech (MSB)': FINTECH,
  'Fund or holding company': COMPANY,
}

/** What's missing, in the words the checklist uses. */
const MISSING: Record<DocumentField, string> = {
  incorporation: 'Upload your certificate of incorporation',
  proofOfAddress: 'Upload a proof of address',
  ownershipChart: 'Upload your ownership chart',
  bankStatement: 'Upload a business bank statement',
  regulatoryLicence: 'Upload your regulatory licence',
}

/** The documents an application needs. Until its entity type is chosen, a company's. */
export function documentChecklist(kind: EntityKind | undefined): DocumentField[] {
  if (!kind) return COMPANY

  return CHECKLIST[kind]
}

/** The documents that are kept: only those on the checklist. */
export function applicableDocuments(answers: DocumentsAnswers, kind: EntityKind | undefined): DocumentsAnswers {
  const parsed = DocumentsAnswers.parse(answers)
  const kept: DocumentsAnswers = {}

  for (const field of documentChecklist(kind)) {
    if (parsed[field]) kept[field] = parsed[field]
  }

  return kept
}

/** The documents on screen that differ from the saved ones. */
export function changedDocuments(on: DocumentsAnswers, saved: DocumentsAnswers): DocumentField[] {
  return DocumentsAnswers.keyof().options.filter((field) => JSON.stringify(on[field]) !== JSON.stringify(saved[field]))
}

/** Each uploaded file that can't be kept, and why. */
export function documentUploadProblems(answers: DocumentsAnswers): FieldProblem<DocumentField>[] {
  return fileProblems(DocumentsAnswers.keyof().options.map((field) => ({ field, file: answers[field] })))
}

/** Each document on the checklist that is still to upload. */
export function documentProblems(
  answers: DocumentsAnswers,
  kind: EntityKind | undefined,
): FieldProblem<DocumentField>[] {
  const missing = documentChecklist(kind).filter((field) => !answers[field])

  return missing.map((field) => ({ field, message: MISSING[field] }))
}

/** The section's status: complete once every document on the checklist is in. */
export function documentsStatus(answers: DocumentsAnswers, kind: EntityKind | undefined): SectionStatus {
  if (Object.values(answers).every((file) => file === undefined)) return 'Not started'

  if (documentProblems(answers, kind).length > 0) return 'In progress'

  return 'Complete'
}
