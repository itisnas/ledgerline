import {
  SECTION_STATUS,
  DocumentsAnswers,
  type DocumentField,
  type EntityKind,
  type SectionStatus,
  type UploadedDocument,
} from '@/contract'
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
  private_limited_company: COMPANY,
  public_limited_company: COMPANY,
  llp_or_partnership: COMPANY,
  sole_trader: COMPANY,
  fintech_payment_institution: FINTECH,
  fintech_e_money_institution: FINTECH,
  fintech_money_service_business: FINTECH,
  fund_or_holding_company: COMPANY,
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

const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000

/** The date the mock reads from a file, which it never sees: two weeks before the upload, so a new one is in date. */
export const dateOnFile = (uploadedAt: string) =>
  new Date(Date.parse(uploadedAt) - TWO_WEEKS).toISOString().slice(0, 10)

const isSameFile = (one: UploadedDocument, other: UploadedDocument | undefined) =>
  one.name === other?.name && one.size === other.size && one.uploadedAt === other.uploadedAt

/** Each document with its date: one already saved keeps the date read then, and a new one is read now. */
export function datedDocuments(answers: DocumentsAnswers, saved: DocumentsAnswers): DocumentsAnswers {
  const dated: DocumentsAnswers = {}

  for (const field of DocumentsAnswers.keyof().options) {
    const document = answers[field]
    if (!document) continue

    const kept = saved[field]
    const datedOn = isSameFile(document, kept) ? kept?.datedOn : dateOnFile(document.uploadedAt)
    dated[field] = { ...document, datedOn }
  }

  return dated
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
  if (Object.values(answers).every((file) => file === undefined)) return SECTION_STATUS.not_started

  if (documentProblems(answers, kind).length > 0) return SECTION_STATUS.in_progress

  return SECTION_STATUS.complete
}
