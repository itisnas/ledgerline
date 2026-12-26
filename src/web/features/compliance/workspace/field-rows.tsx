import {
  DocumentField,
  type ApplicationPerson,
  type CaseFile,
  type IdCheckStatus,
  type IdentityCheck,
  type SectionName,
  type UploadedDocument,
} from '@/contract'
import { fieldLabel, personField, type CompanyField, type PersonField } from '@/domain/compliance/field-names'
import { reviewFields } from '@/domain/compliance/review'
import { formatDate, formatFileSize, formatFullDate, formatList } from '@/web/lib/format'

/** One field as the reviewer reads it (canvas CmpWorkspace `.frow`). */
export type FieldRow = { field: string; label: string; value: string; note?: string; mono?: boolean }

/** A row's value and what is said under it; its label is the field's name. */
type RowValue = { value: string; note?: string; mono?: boolean }

type RowOf = (file: CaseFile, field: string) => RowValue

const NOT_GIVEN = 'Not given'

/** An answer as words: a list joined, a yes or no spelled out. */
function answerText(answer: string | boolean | string[] | undefined) {
  if (answer === undefined) return NOT_GIVEN
  if (Array.isArray(answer)) return formatList(answer)
  if (typeof answer === 'boolean') return answer ? 'Yes' : 'No'

  return answer
}

const entityTypeRow: RowOf = ({ application }, field) => {
  const { entityType, kind } = application
  const answers: Record<string, string | boolean | string[] | undefined> = { ...entityType, kind }

  return { value: answerText(answers[field]) }
}

/** The first line of an address, e.g. "Unit 3", which is where two addresses usually differ. */
const firstLine = (address: string) => address.split(',')[0]

const withoutScheme = (website: string) => website.replace(/^https?:\/\//, '')

const companyRow: RowOf = ({ application, register }, field) => {
  const details = application.companyDetails
  const fromRegister = details.source === 'Companies House' ? 'From Companies House' : undefined
  const answers: Record<CompanyField, RowValue> = {
    country: { value: details.country ?? NOT_GIVEN },
    legalName: { value: details.legalName ?? NOT_GIVEN, note: fromRegister },
    companyNumber: { value: details.companyNumber ?? NOT_GIVEN, note: fromRegister, mono: true },
    incorporatedOn: { value: details.incorporatedOn ? formatFullDate(details.incorporatedOn) : NOT_GIVEN },
    sicCode: { value: details.sicCode ?? NOT_GIVEN },
    registeredAddress: {
      value: details.registeredAddress ?? NOT_GIVEN,
      note:
        register && details.registeredAddress !== register.registeredAddress
          ? `Doesn’t match Companies House: ${firstLine(register.registeredAddress)}`
          : undefined,
    },
    tradingName: { value: details.tradingName ?? NOT_GIVEN },
    tradingAddress: { value: details.tradingAddress ?? 'Same as registered address' },
    website: { value: details.website ? withoutScheme(details.website) : NOT_GIVEN },
    phone: {
      value: details.phoneNumber ? `${details.phoneCode ?? ''} ${details.phoneNumber}`.trim() : NOT_GIVEN,
    },
  }
  const rows: Record<string, RowValue> = answers

  return rows[field]
}

const profileRow: RowOf = ({ application }, field) => {
  const { monthlyVolume, ...profile } = application.businessProfile
  const answers: Record<string, string | string[] | undefined> = {
    ...profile,
    monthlyVolume: monthlyVolume && `£${monthlyVolume}`,
  }

  return { value: answerText(answers[field]) }
}

/** An ID check as compliance words it: a verified check passed. */
export const ID_CHECK: Record<IdCheckStatus, string> = {
  'Not sent': 'Not sent',
  'Link sent': 'Link sent, not started',
  'In progress': 'In progress',
  Verified: 'Passed',
  Failed: 'Failed',
}

/** A person's titles, e.g. Director; owning a share is said with its percentage instead. */
export const titlesOf = (person: ApplicationPerson) => person.roles.filter((role) => role !== 'Owner')

/** "Director · 100% owner" */
function rolesOf(person: ApplicationPerson) {
  const roles = titlesOf(person)
  const owner = person.ownership === undefined ? [] : [`${person.ownership}% owner`]

  return [...roles, ...owner].join(' · ')
}

/** "0.97" */
export const livenessScore = (liveness: number) => liveness.toFixed(2)

/**
 * "Passed · Passport · liveness 0.97": the applicant's own check names the document they showed; others' checks are by
 * link. A finished check gives its liveness score.
 */
function idCheckText(person: ApplicationPerson, document: string | undefined) {
  const shown = person.isYou && document ? [document] : []
  const liveness = person.liveness === undefined ? [] : [`liveness ${livenessScore(person.liveness)}`]

  return [ID_CHECK[person.idCheck], ...shown, ...liveness].join(' · ')
}

function personRow(person: ApplicationPerson, detail: string, document?: string): RowValue {
  const details: Record<PersonField, RowValue> = {
    details: {
      value: rolesOf(person),
      note: `${person.email} · ${person.mobileCode} ${person.mobileNumber}`,
    },
    dateOfBirth: { value: person.dateOfBirth ? formatFullDate(person.dateOfBirth) : NOT_GIVEN },
    nationality: { value: person.nationality ?? NOT_GIVEN },
    homeAddress: { value: person.homeAddress },
    idCheck: { value: idCheckText(person, document), note: person.idCheckProblem },
  }
  const rows: Record<string, RowValue> = details

  return rows[detail]
}

const peopleRow: RowOf = ({ application }, field) => {
  const { person, detail } = personField(application, field)

  return personRow(person, detail, application.identity.document)
}

const IDENTITY_CHECK: Record<IdentityCheck, string> = {
  'Not submitted': 'Not submitted',
  Submitted: 'Submitted, not finished',
  Verified: 'Passed',
  Failed: 'Failed',
}

const identityRow: RowOf = ({ application }, field) => {
  const { identity } = application
  const rows: Record<string, RowValue> = {
    document: {
      value: identity.document ?? NOT_GIVEN,
      note: identity.selfieAt ? `Selfie taken ${formatDate(identity.selfieAt)}` : undefined,
    },
    check: { value: IDENTITY_CHECK[identity.check], note: identity.checkProblem },
  }

  return rows[field]
}

/** "dated 02/09/26", where the document's date is known: the date the reviewer judges it by. */
export const datedPart = (document: UploadedDocument) =>
  document.datedOn ? [`dated ${formatDate(document.datedOn)}`] : []

/** "1.1 MB · uploaded 18/11/26 · dated 02/09/26" */
function uploadNote(document: UploadedDocument) {
  return [formatFileSize(document.size), `uploaded ${formatDate(document.uploadedAt)}`, ...datedPart(document)].join(
    ' · ',
  )
}

const documentRow: RowOf = ({ application }, field) => {
  const key = DocumentField.parse(field)
  const document = application.documents[key]

  return {
    value: document?.name ?? 'Not uploaded',
    note: document && uploadNote(document),
  }
}

const declarationRow: RowOf = ({ application }, field) => {
  const confirmed: Record<string, boolean | undefined> = { ...application.declarations }

  return { value: confirmed[field] ? 'Confirmed' : 'Not confirmed' }
}

const ROW_OF: Record<SectionName, RowOf> = {
  'Entity type': entityTypeRow,
  'Company details': companyRow,
  'Business profile': profileRow,
  People: peopleRow,
  'Verify your identity': identityRow,
  Documents: documentRow,
  'Declarations and review': declarationRow,
}

/** The section's fields, in the order the reviewer checks them. */
export const sectionRows = (file: CaseFile, section: SectionName): FieldRow[] =>
  reviewFields(file.application, section).map((field) => ({
    field,
    label: fieldLabel(file.application, { section, field }),
    ...ROW_OF[section](file, field),
  }))

/** The fields of `section` the client changed when they last resubmitted. */
export const changesIn = (file: CaseFile, section: SectionName) =>
  file.changes.filter((change) => change.section === section).map((change) => change.field)

/** What a field read when the reviewer last saw it; none for a field that wasn't there then, like a new person's. */
export function previousValue(file: CaseFile, section: SectionName, field: string) {
  const { previous } = file
  if (!previous || !reviewFields(previous, section).includes(field)) return undefined

  return ROW_OF[section]({ ...file, application: previous }, field).value
}
