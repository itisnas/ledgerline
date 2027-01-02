import {
  SECTION,
  type Application,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type Declaration,
  type DocumentField,
  type EntityTypeAnswers,
  type FieldRef,
  type PersonDetails,
  type SectionName,
} from '@/contract'
import { personName } from '../onboarding/people'

// Each table is its section's one list of fields: what a reviewer checks, in this order, and what each is called. The
// client's answers key them, so a new answer fails the typecheck until it is given a field here. Which documents apply,
// and their order, is the checklist's; a person's first field, `details`, has their name for its label.

/** The kind says which business was chosen. */
export type EntityTypeField = 'kind' | keyof Omit<EntityTypeAnswers, 'business'>

const ENTITY_TYPE: Record<EntityTypeField, string> = {
  kind: 'Entity type',
  licenceType: 'Licence type',
  regulator: 'Regulator',
  licenceNumber: 'Licence number',
  holdsClientMoney: 'Client money',
  fundAdministrator: 'Fund administrator',
  investorTypes: 'Who invests in it',
}

/** Read together, as the phone number. */
export type PhoneAnswer = 'phoneCode' | 'phoneNumber'

/**
 * `source` is how the details were found, not one of them. A trading address is given only when it isn't the registered
 * one, so it answers `tradingAddressSame` too.
 */
type CompanyAnswer = keyof Omit<CompanyDetailsAnswers, 'source' | 'tradingAddressSame' | PhoneAnswer>
export type CompanyField = CompanyAnswer | 'phone'

const COMPANY: Record<CompanyField, string> = {
  country: 'Country of incorporation',
  legalName: 'Legal name',
  companyNumber: 'Company number',
  incorporatedOn: 'Incorporated',
  sicCode: 'SIC code',
  registeredAddress: 'Registered address',
  tradingName: 'Trading name',
  tradingAddress: 'Trading address',
  website: 'Website',
  phone: 'Phone',
}

const PROFILE: Record<keyof BusinessProfileAnswers, string> = {
  description: 'What the business does',
  industry: 'Industry',
  fundsSource: 'Source of funds',
  monthlyVolume: 'Expected monthly volume',
  paymentsPerMonth: 'Payments a month',
  countries: 'Countries',
  currencies: 'Currencies',
  purposes: 'Payment purposes',
}

/** Who a person is: read together in their first row, whose name is theirs. */
export type WhoTheyAre = 'roles' | 'firstName' | 'lastName' | 'email' | 'mobileCode' | 'mobileNumber' | 'ownership'
type PersonDetail = keyof Omit<PersonDetails, WhoTheyAre> | 'idCheck'
export type PersonField = 'details' | PersonDetail

const PERSON: Record<PersonDetail, string> = {
  dateOfBirth: 'Date of birth',
  nationality: 'Nationality',
  homeAddress: 'Home address',
  idCheck: 'ID check',
}

const IDENTITY: Record<'document' | 'check', string> = { document: 'ID document', check: 'Identity check' }

const DOCUMENTS: Record<DocumentField, string> = {
  incorporation: 'Certificate of incorporation',
  proofOfAddress: 'Proof of address',
  ownershipChart: 'Ownership chart',
  bankStatement: 'Bank statement',
  regulatoryLicence: 'Regulatory licence',
}

const DECLARATIONS: Record<Declaration, string> = {
  accurate: 'The information is accurate',
  authorised: 'Authorised to apply',
  notPoliticallyExposed: 'No one is politically exposed',
}

/** Each section's names by field; People's by detail, the part of the field after the person's id. */
export const LABELS: Record<SectionName, Record<string, string>> = {
  entity_type: ENTITY_TYPE,
  company_details: COMPANY,
  business_profile: PROFILE,
  people: PERSON,
  identity: IDENTITY,
  documents: DOCUMENTS,
  declarations: DECLARATIONS,
}

/** A People field's person, by the id before the dot ("daniel.dateOfBirth"), and which of their details it is. */
export function personField(application: Application, field: string) {
  const [personId, detail] = field.split('.')
  const person = application.people.find((candidate) => candidate.id === personId)
  if (!person) throw new Error(`No person ${personId} in ${application.id}`)

  return { person, detail }
}

/** What a field is called in its section's list, as the reviewer reads it; a person's first row is their name. */
export function fieldLabel(application: Application, { section, field }: FieldRef) {
  if (section !== SECTION.people) return LABELS[section][field]

  const { person, detail } = personField(application, field)

  return detail === 'details' ? personName(person) : LABELS.people[detail]
}

/** "Date of birth" mid-sentence; an initialism such as "ID" keeps its capitals. */
const midSentence = (label: string) => (label[1] === label[1].toUpperCase() ? label : label.toLowerCase())

/** A field named outside its section, as the audit log does: a person's detail says whose it is. */
export function fieldName(application: Application, ref: FieldRef) {
  if (ref.section !== SECTION.people) return fieldLabel(application, ref)

  const { person, detail } = personField(application, ref.field)
  const name = personName(person)

  return detail === 'details' ? name : `${name}’s ${midSentence(LABELS.people[detail])}`
}

/** A field named mid-sentence: "proof of address", while a person's detail starts with their name. */
export function fieldNameInSentence(application: Application, ref: FieldRef) {
  const name = fieldName(application, ref)

  return ref.section === SECTION.people ? name : midSentence(name)
}
