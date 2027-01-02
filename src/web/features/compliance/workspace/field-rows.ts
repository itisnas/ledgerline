import {
  DETAILS_SOURCE,
  DocumentField,
  type ApplicationPerson,
  type BusinessProfileAnswers,
  type CaseFile,
  type Country,
  type IdentityDocument,
  type IdentityCheck,
  type SectionName,
  type UploadedDocument,
} from '@/contract'
import {
  fieldLabel,
  personField,
  type CompanyField,
  type EntityTypeField,
  type PersonField,
} from '@/domain/compliance/field-names'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { reviewFields } from '@/domain/compliance/review'
import { formatDate, formatFileSize, formatFullDate, formatList } from '@/web/lib/format'
import { datedPart, ID_CHECK_RESULT, livenessScore, titlesOf } from '../case-copy'
import {
  ENTITY_KIND_LABEL,
  FUNDS_SOURCE_LABEL,
  IDENTITY_DOCUMENT_LABEL,
  INDUSTRY_LABEL,
  INVESTOR_TYPE_LABEL,
  LICENCE_TYPE_LABEL,
  PAYMENT_PURPOSE_LABEL,
  PAYMENTS_PER_MONTH_LABEL,
  REGULATOR_LABEL,
  volumeInPounds,
} from '@/web/lib/answer-labels'

/** One field as the reviewer reads it (canvas CmpWorkspace `.frow`). */
export type FieldRow = { field: string; label: string; value: string; note?: string; mono?: boolean }

/** A row's value and what is said under it; its label is the field's name. */
type RowValue = { value: string; note?: string; mono?: boolean }

type RowOf = (file: CaseFile, field: string) => RowValue

/** The row for `field`, which comes as any string: the case file names its fields that way. */
const rowFor = (rows: Record<string, RowValue>, field: string) => rows[field]

const NOT_GIVEN = 'Not given'

/** A value in the reviewer's words, or that it wasn't given. */
function given<Value>(value: Value | undefined, inWords: (value: Value) => string) {
  return value ? inWords(value) : NOT_GIVEN
}

const countryName = (country: Country) => COUNTRIES[country].name

/** An answer, its codes already put into words. */
type Answer = string | boolean | string[] | undefined

/** An answer as one line: a list joined, a yes or no spelled out. */
function answerText(answer: Answer) {
  if (answer === undefined) return NOT_GIVEN
  if (Array.isArray(answer)) return formatList(answer)
  if (typeof answer === 'boolean') return answer ? 'Yes' : 'No'

  return answer
}

/** The row for `field`, where a section's rows are only its answers. */
const answerRow = (answers: Record<string, Answer>, field: string): RowValue => ({ value: answerText(answers[field]) })

const entityTypeRow: RowOf = ({ application }, field) => {
  const { kind, entityType } = application
  const { licenceType, regulator, investorTypes } = entityType
  const answers: Record<EntityTypeField, Answer> = {
    kind: kind && ENTITY_KIND_LABEL[kind],
    licenceType: licenceType && LICENCE_TYPE_LABEL[licenceType],
    regulator: regulator && REGULATOR_LABEL[regulator],
    licenceNumber: entityType.licenceNumber,
    holdsClientMoney: entityType.holdsClientMoney,
    fundAdministrator: entityType.fundAdministrator,
    investorTypes: investorTypes?.map((type) => INVESTOR_TYPE_LABEL[type]),
  }

  return answerRow(answers, field)
}

/** The first line of an address, e.g. "Unit 3", which is where two addresses usually differ. */
const firstLine = (address: string) => address.split(',')[0]

const withoutScheme = (website: string) => website.replace(/^https?:\/\//, '')

/** Warns of a registered address that isn't the one on the register. */
function addressNote(address: string | undefined, register: CaseFile['register']) {
  if (!register || address === register.registeredAddress) return undefined

  return `Doesn’t match Companies House: ${firstLine(register.registeredAddress)}`
}

const companyRow: RowOf = ({ application, register }, field) => {
  const details = application.companyDetails
  const { phoneCode = '', registeredAddress } = details
  const fromRegister = details.source === DETAILS_SOURCE.companies_house ? 'From Companies House' : undefined
  const rows: Record<CompanyField, RowValue> = {
    country: { value: given(details.country, countryName) },
    legalName: { value: answerText(details.legalName), note: fromRegister },
    companyNumber: { value: answerText(details.companyNumber), note: fromRegister, mono: true },
    incorporatedOn: { value: given(details.incorporatedOn, formatFullDate) },
    sicCode: { value: answerText(details.sicCode) },
    registeredAddress: { value: answerText(registeredAddress), note: addressNote(registeredAddress, register) },
    tradingName: { value: answerText(details.tradingName) },
    tradingAddress: { value: details.tradingAddress ?? 'Same as registered address' },
    website: { value: given(details.website, withoutScheme) },
    phone: { value: given(details.phoneNumber, (number) => `${phoneCode} ${number}`.trim()) },
  }

  return rowFor(rows, field)
}

const profileRow: RowOf = ({ application }, field) => {
  const profile = application.businessProfile
  const { industry, fundsSource, monthlyVolume, paymentsPerMonth } = profile
  const answers: Record<keyof BusinessProfileAnswers, Answer> = {
    description: profile.description,
    industry: industry && INDUSTRY_LABEL[industry],
    fundsSource: fundsSource && FUNDS_SOURCE_LABEL[fundsSource],
    monthlyVolume: monthlyVolume && volumeInPounds(monthlyVolume),
    paymentsPerMonth: paymentsPerMonth && PAYMENTS_PER_MONTH_LABEL[paymentsPerMonth],
    countries: profile.countries?.map(countryName),
    currencies: profile.currencies,
    purposes: profile.purposes?.map((purpose) => PAYMENT_PURPOSE_LABEL[purpose]),
  }

  return answerRow(answers, field)
}

/** "Director · 100% owner" */
function rolesOf(person: ApplicationPerson) {
  const roles = titlesOf(person)
  const owner = person.ownership === undefined ? [] : [`${person.ownership}% owner`]

  return [...roles, ...owner].join(' · ')
}

/**
 * "Passed · Passport · liveness 0.97": the applicant's own check names the document they showed; others' checks are by
 * link. A finished check gives its liveness score.
 */
function idCheckText(person: ApplicationPerson, document: IdentityDocument | undefined) {
  const shown = person.isYou && document ? [IDENTITY_DOCUMENT_LABEL[document]] : []
  const liveness = person.liveness === undefined ? [] : [`liveness ${livenessScore(person.liveness)}`]

  return [ID_CHECK_RESULT[person.idCheck], ...shown, ...liveness].join(' · ')
}

function personRow(person: ApplicationPerson, detail: string, document?: IdentityDocument): RowValue {
  const rows: Record<PersonField, RowValue> = {
    details: {
      value: rolesOf(person),
      note: `${person.email} · ${person.mobileCode} ${person.mobileNumber}`,
    },
    dateOfBirth: { value: given(person.dateOfBirth, formatFullDate) },
    nationality: { value: given(person.nationality, countryName) },
    homeAddress: { value: person.homeAddress },
    idCheck: { value: idCheckText(person, document), note: person.idCheckProblem },
  }

  return rowFor(rows, detail)
}

const peopleRow: RowOf = ({ application }, field) => {
  const { person, detail } = personField(application, field)

  return personRow(person, detail, application.identity.document)
}

const IDENTITY_CHECK_RESULT: Record<IdentityCheck, string> = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted, not finished',
  verified: 'Passed',
  failed: 'Failed',
}

const identityRow: RowOf = ({ application }, field) => {
  const { identity } = application
  const rows: Record<string, RowValue> = {
    document: {
      value: given(identity.document, (document) => IDENTITY_DOCUMENT_LABEL[document]),
      note: identity.selfieAt ? `Selfie taken ${formatDate(identity.selfieAt)}` : undefined,
    },
    check: { value: IDENTITY_CHECK_RESULT[identity.check], note: identity.checkProblem },
  }

  return rowFor(rows, field)
}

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
  entity_type: entityTypeRow,
  company_details: companyRow,
  business_profile: profileRow,
  people: peopleRow,
  identity: identityRow,
  documents: documentRow,
  declarations: declarationRow,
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
