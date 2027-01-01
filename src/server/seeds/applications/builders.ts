import {
  IDENTITY_CHECK,
  ID_CHECK_STATUS,
  SECTION_STATUS,
  BUSINESS_KIND,
  COUNTRY,
  DEMO_EMAIL,
  FUNDS_SOURCE,
  IDENTITY_DOCUMENT,
  MONTHLY_VOLUME,
  PAYMENTS_PER_MONTH,
  PAYMENT_PURPOSE,
  PERSON_ROLE,
  SectionName,
  type Application,
  type ApplicationPerson,
  type BusinessProfileAnswers,
  type DocumentsAnswers,
  type Identity,
  type Industry,
  type SectionStatus,
} from '@/contract'
import { ONBOARDING_CONTACT } from '@/domain/onboarding/applications'
import { dateOnFile } from '@/domain/onboarding/documents'
import { FINDINGS } from '@/domain/onboarding/id-checks'
import { ANDREW_PERSON } from '../person-ids'
import { ANDREW_ID } from '../user-ids'

/** The seven sections, in order, with these statuses. */
export function sectionsWith(statuses: SectionStatus[]): Application['sections'] {
  return SectionName.options.map((name, i) => ({ name, status: statuses[i], version: 1 }))
}

/** Every section with the same status. */
function allSections(status: SectionStatus): Application['sections'] {
  return SectionName.options.map((name) => ({ name, status, version: 1 }))
}

export const ALL_COMPLETE = allSections(SECTION_STATUS.complete)

export const PRIVATE_LIMITED = { business: BUSINESS_KIND.private_limited_company }

/** What Andrew's seeded applications share: they're his, and Elena is their contact. */
export const ANDREWS = { userId: ANDREW_ID, contact: ONBOARDING_CONTACT } as const

/**
 * What an application of a client other than Andrew and Sam starts from: its own client, and Elena as their contact. Only
 * the compliance console sees it, so its client needs no sign-in.
 */
export const otherClients = (id: string) => ({ id, userId: `u-${id}`, contact: ONBOARDING_CONTACT })

/** What most seeded people share: someone other than you, British, with a UK mobile, whose check hasn't started. */
export const SOMEONE_ELSE = {
  version: 1,
  isYou: false,
  nationality: COUNTRY.GB,
  mobileCode: '+44',
  idCheck: ID_CHECK_STATUS.not_sent,
} as const

/** Andrew as a person on his applications: he verifies his own identity in Section 5. */
export const ANDREW = {
  id: ANDREW_PERSON,
  version: 1,
  isYou: true,
  firstName: 'Andrew',
  lastName: 'Mensah',
  dateOfBirth: '1979-03-22',
  nationality: COUNTRY.GB,
  email: DEMO_EMAIL.andrew,
  mobileCode: '+44',
  mobileNumber: '7700 900482',
  homeAddress: '27 Elgin Crescent, London W11 2JD',
} as const

export const ANDREW_DIRECTOR: ApplicationPerson = {
  ...ANDREW,
  roles: [PERSON_ROLE.director],
  idCheck: ID_CHECK_STATUS.verified,
}

/** Another client as a person on their own application: its director, who verified their identity. */
export function clientDirector(firstName: string, lastName: string, email: string): ApplicationPerson {
  return {
    ...SOMEONE_ELSE,
    id: firstName.toLowerCase(),
    isYou: true,
    roles: [PERSON_ROLE.director, PERSON_ROLE.owner],
    firstName,
    lastName,
    dateOfBirth: '1980-06-15',
    email,
    mobileNumber: '7700 900100',
    homeAddress: '1 High Street, London EC1A 1AA',
    ownership: 100,
    idCheck: ID_CHECK_STATUS.verified,
  }
}

/** A finished Business profile for a business that trades in the UK. */
export function ukProfile(description: string, industry: Industry): BusinessProfileAnswers {
  return {
    description,
    industry,
    fundsSource: FUNDS_SOURCE.trading_revenue,
    countries: [COUNTRY.GB],
    currencies: ['GBP'],
    monthlyVolume: MONTHLY_VOLUME['100k_to_500k'],
    paymentsPerMonth: PAYMENTS_PER_MONTH['50_to_200'],
    purposes: [PAYMENT_PURPOSE.supplier_payments, PAYMENT_PURPOSE.customer_payments],
  }
}

/** Andrew's own check on an application he finished: his passport, verified a few minutes after he submitted it. */
export function verifiedPassport(submittedAt: string): Identity {
  const verifiedAt = new Date(Date.parse(submittedAt) + 5 * 60_000).toISOString()

  return {
    document: IDENTITY_DOCUMENT.passport,
    front: { name: 'passport.jpg', size: 2_097_152 },
    selfieAt: submittedAt,
    check: IDENTITY_CHECK.verified,
    checkChangedAt: verifiedAt,
    ...FINDINGS.verified,
  }
}

/** A company's four documents, all uploaded when its sections were finished, each dated as the mock reads it. */
export function companyDocuments(uploadedAt: string): DocumentsAnswers {
  const datedOn = dateOnFile(uploadedAt)

  return {
    incorporation: { name: 'certificate-of-incorporation.pdf', size: 398_336, uploadedAt, datedOn },
    proofOfAddress: { name: 'utility-bill.pdf', size: 1_153_434, uploadedAt, datedOn },
    ownershipChart: { name: 'ownership-chart.png', size: 245_760, uploadedAt, datedOn },
    bankStatement: { name: 'bank-statement.pdf', size: 870_400, uploadedAt, datedOn },
  }
}

/** A fintech's: a company's four, and its licence. */
export function fintechDocuments(uploadedAt: string): DocumentsAnswers {
  const licence = { name: 'fca-licence.pdf', size: 512_000, uploadedAt, datedOn: dateOnFile(uploadedAt) }

  return { ...companyDocuments(uploadedAt), regulatoryLicence: licence }
}

/** The documents, with a proof of address dated more than 3 months before review: the one a reviewer flags. */
export function withOldProof(documents: DocumentsAnswers, datedOn: string): DocumentsAnswers {
  const { proofOfAddress } = documents
  if (!proofOfAddress) throw new Error('There is no proof of address to date')

  return { ...documents, proofOfAddress: { ...proofOfAddress, datedOn } }
}
