import {
  DocumentField,
  type ApplicationPerson,
  type CaseFile,
  type IdCheckStatus,
  type IdentityCheck,
  type SectionName,
  type UploadedDocument,
} from '@/contract'
import { reviewFields } from '@/domain/compliance/review'
import { personName } from '@/domain/onboarding/people'
import { formatDate, formatFileSize, formatFullDate, formatList } from '@/web/lib/format'

/** One field as the reviewer reads it (canvas CmpWorkspace `.frow`). */
export type FieldRow = { field: string; label: string; value: string; note?: string; mono?: boolean }

type RowOf = (file: CaseFile, field: string) => FieldRow

const NOT_GIVEN = 'Not given'

const ENTITY_TYPE_LABELS: Record<string, string> = {
  kind: 'Entity type',
  licenceType: 'Licence type',
  regulator: 'Regulator',
  licenceNumber: 'Licence number',
  holdsClientMoney: 'Client money',
  fundAdministrator: 'Fund administrator',
  investorTypes: 'Who invests in it',
}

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

  return { field, label: ENTITY_TYPE_LABELS[field], value: answerText(answers[field]) }
}

/** The first line of an address, e.g. "Unit 3", which is where two addresses usually differ. */
const firstLine = (address: string) => address.split(',')[0]

const withoutScheme = (website: string) => website.replace(/^https?:\/\//, '')

const companyRow: RowOf = ({ application, register }, field) => {
  const details = application.companyDetails
  const fromRegister = details.source === 'Companies House' ? 'From Companies House' : undefined
  const rows: Record<string, FieldRow> = {
    legalName: { field, label: 'Legal name', value: details.legalName ?? NOT_GIVEN, note: fromRegister },
    companyNumber: {
      field,
      label: 'Company number',
      value: details.companyNumber ?? NOT_GIVEN,
      note: fromRegister,
      mono: true,
    },
    incorporatedOn: {
      field,
      label: 'Incorporated',
      value: details.incorporatedOn ? formatFullDate(details.incorporatedOn) : NOT_GIVEN,
    },
    registeredAddress: {
      field,
      label: 'Registered address',
      value: details.registeredAddress ?? NOT_GIVEN,
      note:
        register && details.registeredAddress !== register.registeredAddress
          ? `Doesn’t match Companies House: ${firstLine(register.registeredAddress)}`
          : undefined,
    },
    tradingName: { field, label: 'Trading name', value: details.tradingName ?? NOT_GIVEN },
    website: { field, label: 'Website', value: details.website ? withoutScheme(details.website) : NOT_GIVEN },
    phone: {
      field,
      label: 'Phone',
      value: details.phoneNumber ? `${details.phoneCode ?? ''} ${details.phoneNumber}`.trim() : NOT_GIVEN,
    },
  }

  return rows[field]
}

const PROFILE_LABELS: Record<string, string> = {
  description: 'What the business does',
  industry: 'Industry',
  fundsSource: 'Source of funds',
  monthlyVolume: 'Expected monthly volume',
  paymentsPerMonth: 'Payments a month',
  countries: 'Countries',
}

const profileRow: RowOf = ({ application }, field) => {
  const { monthlyVolume, ...profile } = application.businessProfile
  const answers: Record<string, string | string[] | undefined> = {
    ...profile,
    monthlyVolume: monthlyVolume && `£${monthlyVolume}`,
  }

  return { field, label: PROFILE_LABELS[field], value: answerText(answers[field]) }
}

/** An ID check as compliance words it: a verified check passed. */
const ID_CHECK: Record<IdCheckStatus, string> = {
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

/** "Passed · Passport": the applicant's own check names the document they showed; others' checks are by link. */
function idCheckText(person: ApplicationPerson, document: string | undefined) {
  const shown = person.isYou && document ? [document] : []

  return [ID_CHECK[person.idCheck], ...shown].join(' · ')
}

function personRow(person: ApplicationPerson, field: string, detail: string, document?: string): FieldRow {
  const rows: Record<string, FieldRow> = {
    details: {
      field,
      label: personName(person),
      value: rolesOf(person),
      note: `${person.email} · ${person.mobileCode} ${person.mobileNumber}`,
    },
    dateOfBirth: {
      field,
      label: 'Date of birth',
      value: person.dateOfBirth ? formatFullDate(person.dateOfBirth) : NOT_GIVEN,
    },
    nationality: { field, label: 'Nationality', value: person.nationality ?? NOT_GIVEN },
    idCheck: { field, label: 'ID check', value: idCheckText(person, document), note: person.idCheckProblem },
  }

  return rows[detail]
}

const peopleRow: RowOf = ({ application }, field) => {
  const [personId, detail] = field.split('.')
  const person = application.people.find((candidate) => candidate.id === personId)
  if (!person) throw new Error(`No person ${personId} in ${application.id}`)

  return personRow(person, field, detail, application.identity.document)
}

const IDENTITY_CHECK: Record<IdentityCheck, string> = {
  'Not submitted': 'Not submitted',
  Submitted: 'Submitted, not finished',
  Verified: 'Passed',
  Failed: 'Failed',
}

const identityRow: RowOf = ({ application }, field) => {
  const { identity } = application
  const rows: Record<string, FieldRow> = {
    document: {
      field,
      label: 'ID document',
      value: identity.document ?? NOT_GIVEN,
      note: identity.selfieAt ? `Selfie taken ${formatDate(identity.selfieAt)}` : undefined,
    },
    check: { field, label: 'Identity check', value: IDENTITY_CHECK[identity.check], note: identity.checkProblem },
  }

  return rows[field]
}

const DOCUMENT_LABELS: Record<DocumentField, string> = {
  incorporation: 'Certificate of incorporation',
  proofOfAddress: 'Proof of address',
  ownershipChart: 'Ownership chart',
  bankStatement: 'Bank statement',
  regulatoryLicence: 'Regulatory licence',
}

/** "389 KB · uploaded 18/11/26" */
const uploadNote = (document: UploadedDocument) =>
  `${formatFileSize(document.size)} · uploaded ${formatDate(document.uploadedAt)}`

const documentRow: RowOf = ({ application }, field) => {
  const key = DocumentField.parse(field)
  const document = application.documents[key]

  return {
    field,
    label: DOCUMENT_LABELS[key],
    value: document?.name ?? 'Not uploaded',
    note: document && uploadNote(document),
  }
}

const DECLARATION_LABELS: Record<string, string> = {
  accurate: 'The information is accurate',
  authorised: 'Authorised to apply',
  notPoliticallyExposed: 'No one is politically exposed',
}

const declarationRow: RowOf = ({ application }, field) => {
  const confirmed: Record<string, boolean | undefined> = { ...application.declarations }

  return { field, label: DECLARATION_LABELS[field], value: confirmed[field] ? 'Confirmed' : 'Not confirmed' }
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
export const sectionRows = (file: CaseFile, section: SectionName) =>
  reviewFields(file.application, section).map((field) => ROW_OF[section](file, field))

/** The fields of `section` the client changed when they last resubmitted. */
export const changesIn = (file: CaseFile, section: SectionName) =>
  file.changes.filter((change) => change.section === section).map((change) => change.field)

/** What a field read when the reviewer last saw it; none for a field that wasn't there then, like a new person's. */
export function previousValue(file: CaseFile, section: SectionName, field: string) {
  const { previous } = file
  if (!previous || !reviewFields(previous, section).includes(field)) return undefined

  return ROW_OF[section]({ ...file, application: previous }, field).value
}
