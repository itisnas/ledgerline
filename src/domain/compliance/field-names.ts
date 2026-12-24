import type { Application, DocumentField, FieldRef, SectionName } from '@/contract'
import { personName } from '../onboarding/people'

const ENTITY_TYPE: Record<string, string> = {
  kind: 'Entity type',
  licenceType: 'Licence type',
  regulator: 'Regulator',
  licenceNumber: 'Licence number',
  holdsClientMoney: 'Client money',
  fundAdministrator: 'Fund administrator',
  investorTypes: 'Who invests in it',
}

const COMPANY: Record<string, string> = {
  legalName: 'Legal name',
  companyNumber: 'Company number',
  incorporatedOn: 'Incorporated',
  registeredAddress: 'Registered address',
  tradingName: 'Trading name',
  website: 'Website',
  phone: 'Phone',
}

const PROFILE: Record<string, string> = {
  description: 'What the business does',
  industry: 'Industry',
  fundsSource: 'Source of funds',
  monthlyVolume: 'Expected monthly volume',
  paymentsPerMonth: 'Payments a month',
  countries: 'Countries',
}

/** A person's details other than who they are, whose row is their name. */
const PERSON: Record<string, string> = { dateOfBirth: 'Date of birth', nationality: 'Nationality', idCheck: 'ID check' }

const IDENTITY: Record<string, string> = { document: 'ID document', check: 'Identity check' }

const DOCUMENTS: Record<DocumentField, string> = {
  incorporation: 'Certificate of incorporation',
  proofOfAddress: 'Proof of address',
  ownershipChart: 'Ownership chart',
  bankStatement: 'Bank statement',
  regulatoryLicence: 'Regulatory licence',
}

const DECLARATIONS: Record<string, string> = {
  accurate: 'The information is accurate',
  authorised: 'Authorised to apply',
  notPoliticallyExposed: 'No one is politically exposed',
}

/** Each section's names by field; People's by detail, the part of the field after the person's id. */
const LABELS: Record<SectionName, Record<string, string>> = {
  'Entity type': ENTITY_TYPE,
  'Company details': COMPANY,
  'Business profile': PROFILE,
  People: PERSON,
  'Verify your identity': IDENTITY,
  Documents: DOCUMENTS,
  'Declarations and review': DECLARATIONS,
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
  if (section !== 'People') return LABELS[section][field]

  const { person, detail } = personField(application, field)

  return detail === 'details' ? personName(person) : LABELS.People[detail]
}

/** "Date of birth" mid-sentence; an initialism such as "ID" keeps its capitals. */
const midSentence = (label: string) => (label[1] === label[1].toUpperCase() ? label : label.toLowerCase())

/** A field named outside its section, as the audit log does: a person's detail says whose it is. */
export function fieldName(application: Application, ref: FieldRef) {
  if (ref.section !== 'People') return fieldLabel(application, ref)

  const { person, detail } = personField(application, ref.field)
  const name = personName(person)

  return detail === 'details' ? name : `${name}’s ${midSentence(LABELS.People[detail])}`
}

/** A field named mid-sentence: "proof of address", while a person's detail starts with their name. */
export function fieldNameInSentence(application: Application, ref: FieldRef) {
  const name = fieldName(application, ref)

  return ref.section === 'People' ? name : midSentence(name)
}
