import {
  DEMO_EMAIL,
  SectionName,
  type Application,
  type ApplicationPerson,
  type ApplicationStatus,
  type BusinessProfileAnswers,
  type DocumentsAnswers,
  type Identity,
  type Industry,
  type SectionStatus,
} from '@/contract'
import { newDraft, ONBOARDING_CONTACT } from '@/domain/onboarding/applications'
import { ALL_DECLARED, NO_DECLARATIONS } from '@/domain/onboarding/declarations'
import { dateOnFile, NO_DOCUMENTS } from '@/domain/onboarding/documents'
import { FINDINGS } from '@/domain/onboarding/id-checks'
import type { StoredApplication } from '../store/db'
import { seededCompanyDetails } from './companies-house'
import { DECIDED_ELSEWHERE, OTHER_CLIENTS_ID, type DecidedElsewhere } from './other-clients'
import { ANDREW_ID, SAM_ID } from './user-ids'
import { ACME, BETA, KAPPA, LAMBDA, MU, NORTHLIGHT, NU, THETA } from './entity-ids'
import { AMARA, ANDREW_PERSON, BEN, DANIEL, KENJI } from './person-ids'

/** The seven sections, in order, with these statuses. */
function sectionsWith(statuses: SectionStatus[]): Application['sections'] {
  return SectionName.options.map((name, i) => ({ name, status: statuses[i] }))
}

/** Every section with the same status. */
function allSections(status: SectionStatus): Application['sections'] {
  return SectionName.options.map((name) => ({ name, status }))
}

const ALL_COMPLETE = allSections('Complete')

const PRIVATE_LIMITED = { business: 'Private limited company' } as const

/** What Andrew's seeded applications share: they're his, and Elena is their contact. */
const ANDREWS = { userId: ANDREW_ID, contact: ONBOARDING_CONTACT } as const

/** What other clients' seeded applications share: only compliance sees them, and Elena is their contact. */
const OTHER_CLIENTS = { userId: OTHER_CLIENTS_ID, contact: ONBOARDING_CONTACT } as const

/** What most seeded people share: someone other than you, British, with a UK mobile, whose check hasn't started. */
const SOMEONE_ELSE = { isYou: false, nationality: 'United Kingdom', mobileCode: '+44', idCheck: 'Not sent' } as const

/** Andrew as a person on his applications: he verifies his own identity in Section 5. */
const ANDREW = {
  id: ANDREW_PERSON,
  isYou: true,
  firstName: 'Andrew',
  lastName: 'Mensah',
  dateOfBirth: '1979-03-22',
  nationality: 'United Kingdom',
  email: DEMO_EMAIL.andrew,
  mobileCode: '+44',
  mobileNumber: '7700 900482',
  homeAddress: '27 Elgin Crescent, London W11 2JD',
} as const

const ANDREW_DIRECTOR: ApplicationPerson = { ...ANDREW, roles: ['Director'], idCheck: 'Verified' }

/** Mu Trading's people, as on the canvas (OnbS4People). */
const MU_PEOPLE: ApplicationPerson[] = [
  { ...ANDREW, roles: ['Director', 'Signatory'], idCheck: 'In progress', idCheckChangedAt: '2026-12-14T08:30:00Z' },
  {
    ...SOMEONE_ELSE,
    id: KENJI,
    roles: ['Director', 'Owner'],
    firstName: 'Kenji',
    lastName: 'Mori',
    dateOfBirth: '1981-08-14',
    nationality: 'Japan',
    email: 'kenji.mori@mutrading.co.uk',
    mobileNumber: '7700 900233',
    homeAddress: '8 Cleveland Square, London W2 6DH',
    ownership: 60,
    idCheck: 'Verified',
    idCheckChangedAt: '2026-12-02T10:15:00Z',
    ...FINDINGS.Verified,
  },
  {
    ...SOMEONE_ELSE,
    id: AMARA,
    roles: ['Director', 'Owner', 'Signatory'],
    firstName: 'Amara',
    lastName: 'Kowalski',
    dateOfBirth: '1987-05-02',
    email: 'amara.kowalski@mutrading.co.uk',
    mobileNumber: '7700 900561',
    homeAddress: '41 Albion Street, Leeds LS1 6HX',
    ownership: 40,
    idCheck: 'Link sent',
    idCheckChangedAt: '2026-12-12T09:00:00Z',
  },
  {
    ...SOMEONE_ELSE,
    id: BEN,
    roles: ['Signatory'],
    firstName: 'Ben',
    lastName: 'Adeyemi',
    dateOfBirth: '1990-01-19',
    email: 'ben.adeyemi@mutrading.co.uk',
    mobileNumber: '7700 900744',
    homeAddress: '3 Canal Street, Manchester M1 3HE',
  },
]

const DANIEL_OSEI: ApplicationPerson = {
  ...SOMEONE_ELSE,
  id: DANIEL,
  roles: ['Director', 'Owner'],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1984-11-07',
  email: 'daniel.osei@lambdapay.io',
  mobileNumber: '7700 900918',
  homeAddress: '12 Mare Street, London E8 4RP',
  ownership: 25,
  idCheck: 'Verified',
  idCheckChangedAt: '2026-11-01T12:00:00Z',
  ...FINDINGS.Verified,
}

/** Another client as a person on their own application: its director, who verified their identity. */
function clientDirector(firstName: string, lastName: string, email: string): ApplicationPerson {
  return {
    ...SOMEONE_ELSE,
    id: firstName.toLowerCase(),
    isYou: true,
    roles: ['Director', 'Owner'],
    firstName,
    lastName,
    dateOfBirth: '1980-06-15',
    email,
    mobileNumber: '7700 900100',
    homeAddress: '1 High Street, London EC1A 1AA',
    ownership: 100,
    idCheck: 'Verified',
  }
}

/** Mu Trading's Business profile, as on the canvas (OnbS3Profile). */
const MU_PROFILE: BusinessProfileAnswers = {
  description:
    'We import kitchenware and small appliances from manufacturers in China and the UAE and sell them wholesale to independent retailers across the UK and Germany.',
  industry: 'Wholesale trade',
  fundsSource: 'Revenue from trading',
  countries: ['United Kingdom', 'Germany', 'China', 'United Arab Emirates', 'United States'],
  currencies: ['GBP', 'EUR', 'USD', 'CNY', 'AED'],
  monthlyVolume: '100k–500k',
  paymentsPerMonth: '50–200',
  purposes: ['Paying suppliers', 'Receiving customer payments', 'Currency exchange'],
}

/** A finished Business profile for a business that trades in the UK. */
function ukProfile(description: string, industry: Industry): BusinessProfileAnswers {
  return {
    description,
    industry,
    fundsSource: 'Revenue from trading',
    countries: ['United Kingdom'],
    currencies: ['GBP'],
    monthlyVolume: '100k–500k',
    paymentsPerMonth: '50–200',
    purposes: ['Paying suppliers', 'Receiving customer payments'],
  }
}

/** Andrew's own check on an application he finished: his passport, verified a few minutes after he submitted it. */
function verifiedPassport(submittedAt: string): Identity {
  const verifiedAt = new Date(Date.parse(submittedAt) + 5 * 60_000).toISOString()

  return {
    document: 'Passport',
    front: { name: 'passport.jpg', size: 2_097_152 },
    selfieAt: submittedAt,
    check: 'Verified',
    checkChangedAt: verifiedAt,
    ...FINDINGS.Verified,
  }
}

/** Mu Trading's, as on the canvas (OnbS5Identity): his licence chosen, only its front uploaded so far. */
const MU_IDENTITY: Identity = {
  document: 'Driving licence',
  front: { name: 'licence-front.jpg', size: 1_887_437 },
  check: 'Not submitted',
  checkChangedAt: '2026-12-14T08:30:00Z',
}

/** A company's four documents, all uploaded when its sections were finished, each dated as the mock reads it. */
function companyDocuments(uploadedAt: string): DocumentsAnswers {
  const datedOn = dateOnFile(uploadedAt)

  return {
    incorporation: { name: 'certificate-of-incorporation.pdf', size: 398_336, uploadedAt, datedOn },
    proofOfAddress: { name: 'utility-bill.pdf', size: 1_153_434, uploadedAt, datedOn },
    ownershipChart: { name: 'ownership-chart.png', size: 245_760, uploadedAt, datedOn },
    bankStatement: { name: 'bank-statement.pdf', size: 870_400, uploadedAt, datedOn },
  }
}

/** A fintech's: a company's four, and its licence. */
function fintechDocuments(uploadedAt: string): DocumentsAnswers {
  const licence = { name: 'fca-licence.pdf', size: 512_000, uploadedAt, datedOn: dateOnFile(uploadedAt) }

  return { ...companyDocuments(uploadedAt), regulatoryLicence: licence }
}

/** The documents, with a proof of address dated more than 3 months before review: the one a reviewer flags. */
function withOldProof(documents: DocumentsAnswers, datedOn: string): DocumentsAnswers {
  const { proofOfAddress } = documents
  if (!proofOfAddress) throw new Error('There is no proof of address to date')

  return { ...documents, proofOfAddress: { ...proofOfAddress, datedOn } }
}

/** A decided application: everything filled in and checked. */
type Decided = {
  id: string
  companyNumber: string
  website: string
  phoneNumber: string
  reference: string
  entityName: string
  status: ApplicationStatus
  decidedAt: string
  rejectionReason?: string
  /** Its way to the decision, where a board shows it. */
  sectionsFinishedAt?: string
  submittedAt?: string
  reviewStartedAt?: string
}

function closed({ companyNumber, website, phoneNumber, ...application }: Decided): StoredApplication {
  return {
    ...ANDREWS,
    ...application,
    kind: 'Private limited company',
    entityType: PRIVATE_LIMITED,
    companyDetails: seededCompanyDetails(companyNumber, { tradingName: application.entityName, website, phoneNumber }),
    businessProfile: ukProfile(`${application.entityName} sells to businesses across the UK.`, 'Wholesale trade'),
    startedAt: application.decidedAt,
    savedAt: application.decidedAt,
    // Approved before going live took 5 seconds, so live from the decision; without it the live screen would wait forever.
    liveAt: application.status === 'Approved' ? application.decidedAt : undefined,
    sections: ALL_COMPLETE,
    requests: [],
    people: [ANDREW_DIRECTOR],
    identity: verifiedPassport(application.decidedAt),
    documents: companyDocuments(application.decidedAt),
    declarations: ALL_DECLARED,
  }
}

/** Another client's decided application, for the console's Decided tab: submitted and reviewed in the days before. */
function decidedElsewhere({ town, risk: _risk, reviewer, ...application }: DecidedElsewhere): StoredApplication {
  const daysBefore = (days: number) =>
    new Date(Date.parse(application.decidedAt) - days * 24 * 60 * 60 * 1000).toISOString()

  return {
    ...closed({
      ...application,
      website: `https://${application.id}.co.uk`,
      phoneNumber: '20 7946 0999',
      submittedAt: daysBefore(4),
      reviewStartedAt: daysBefore(3),
    }),
    ...OTHER_CLIENTS,
    reviewer,
    people: [clientDirector('Alex', 'Morgan', `alex@${application.id}.co.uk`)],
    businessProfile: ukProfile(`${application.entityName} serves customers around ${town}.`, 'Wholesale trade'),
  }
}

/** Rho Analytics: in review with Owen, resubmitted after he asked about its volumes (canvas CmpResubmitted). */
const RHO: StoredApplication = {
  ...OTHER_CLIENTS,
  id: 'rho',
  reference: 'APP-2026-0438',
  entityName: 'Rho Analytics',
  kind: 'Private limited company',
  entityType: PRIVATE_LIMITED,
  companyDetails: seededCompanyDetails('12480733', {
    tradingName: 'Rho Analytics',
    website: 'https://rhoanalytics.io',
    phoneNumber: '20 7946 0438',
  }),
  // The one field Rho changed when it resubmitted: 100k–500k before.
  businessProfile: {
    ...ukProfile('We build demand-forecasting software for retailers.', 'Technology and software'),
    monthlyVolume: '500k–2m',
  },
  status: 'In review',
  startedAt: '2026-11-24T10:00:00Z',
  savedAt: '2026-12-14T16:20:00Z',
  sectionsFinishedAt: '2026-12-09T17:00:00Z',
  submittedAt: '2026-12-10T10:00:00Z',
  reviewStartedAt: '2026-12-11T09:00:00Z',
  infoRequestedAt: '2026-12-11T14:00:00Z',
  reviewer: 'Owen Price',
  sections: ALL_COMPLETE,
  requests: [],
  people: [clientDirector('Priya', 'Shah', 'priya@rhoanalytics.io')],
  identity: verifiedPassport('2026-12-09T17:00:00Z'),
  documents: companyDocuments('2026-12-09T17:00:00Z'),
  declarations: ALL_DECLARED,
}

/** Sigma Remit: a fintech nobody has claimed yet (canvas CmpQueue, Unassigned). */
const SIGMA: StoredApplication = {
  ...OTHER_CLIENTS,
  id: 'sigma',
  reference: 'APP-2026-0444',
  entityName: 'Sigma Remit',
  kind: 'Fintech (EMI)',
  entityType: {
    business: 'Fintech',
    licenceType: 'E-money institution (EMI)',
    regulator: 'Financial Conduct Authority (UK)',
    licenceNumber: '902118',
    holdsClientMoney: true,
  },
  companyDetails: seededCompanyDetails('13894021', {
    tradingName: 'Sigma Remit',
    website: 'https://sigmaremit.com',
    phoneNumber: '20 7946 0444',
  }),
  // Remittances to the Gulf at volume: High risk on its factors alone (canvas CmpQueue).
  businessProfile: {
    ...ukProfile('We send money home for workers in the UK, mostly to the Gulf.', 'Financial services'),
    countries: ['United Kingdom', 'United Arab Emirates'],
    monthlyVolume: '500k–2m',
  },
  status: 'Submitted',
  startedAt: '2026-11-27T09:00:00Z',
  savedAt: '2026-12-10T17:45:00Z',
  sectionsFinishedAt: '2026-12-10T17:45:00Z',
  submittedAt: '2026-12-10T17:45:00Z',
  sections: ALL_COMPLETE,
  requests: [],
  people: [clientDirector('Tunde', 'Bakare', 'tunde@sigmaremit.com')],
  identity: verifiedPassport('2026-12-10T17:45:00Z'),
  documents: fintechDocuments('2026-12-10T17:45:00Z'),
  declarations: ALL_DECLARED,
}

/** Omicron Freight: submitted the day before the boards, waiting to be claimed. */
const OMICRON: StoredApplication = {
  ...OTHER_CLIENTS,
  id: 'omicron',
  reference: 'APP-2026-0449',
  entityName: 'Omicron Freight',
  kind: 'Private limited company',
  entityType: PRIVATE_LIMITED,
  companyDetails: seededCompanyDetails('12650318', {
    tradingName: 'Omicron Freight',
    website: 'https://omicronfreight.co.uk',
    phoneNumber: '1394 496 0449',
  }),
  businessProfile: ukProfile(
    'We move containers from Felixstowe to warehouses across the Midlands.',
    'Logistics and transport',
  ),
  status: 'Submitted',
  startedAt: '2026-12-01T09:00:00Z',
  savedAt: '2026-12-14T11:00:00Z',
  sectionsFinishedAt: '2026-12-14T11:00:00Z',
  submittedAt: '2026-12-14T11:00:00Z',
  sections: ALL_COMPLETE,
  requests: [],
  people: [clientDirector('Graham', 'Whitlock', 'graham@omicronfreight.co.uk')],
  identity: verifiedPassport('2026-12-14T11:00:00Z'),
  documents: companyDocuments('2026-12-14T11:00:00Z'),
  declarations: ALL_DECLARED,
}

/** The canvas's Applications page: open ones by who they wait on, then closed ones. Then Sam's. */
export const SEED_APPLICATIONS: StoredApplication[] = [
  {
    ...ANDREWS,
    id: LAMBDA,
    reference: 'APP-2026-0422',
    entityName: 'Lambda Pay',
    kind: 'Fintech (PSP)',
    // The canvas's Entity type board, Fintech variant.
    entityType: {
      business: 'Fintech',
      licenceType: 'Payment institution (PSP)',
      regulator: 'Financial Conduct Authority (UK)',
      licenceNumber: '931452',
      holdsClientMoney: true,
    },
    companyDetails: seededCompanyDetails('13377120', {
      tradingName: 'Lambda Pay',
      website: 'https://lambdapay.io',
      phoneNumber: '20 7946 0870',
    }),
    businessProfile: ukProfile('We process card and bank payments for online shops.', 'Financial services'),
    status: 'More information needed',
    startedAt: '2026-10-20T10:00:00Z',
    savedAt: '2026-12-12T11:42:00Z',
    sectionsFinishedAt: '2026-11-02T16:00:00Z',
    submittedAt: '2026-12-01T09:00:00Z',
    reviewStartedAt: '2026-12-03T10:00:00Z',
    infoRequestedAt: '2026-12-12T11:30:00Z',
    // The canvas's overview board (More information needed): Nadia Karim sent the requests.
    reviewer: 'Nadia Karim',
    sections: sectionsWith([
      'Complete',
      'Complete',
      'Complete',
      'Action required',
      'Complete',
      'Action required',
      'Complete',
    ]),
    requests: [
      { section: 'Documents', message: 'Upload a proof of address dated after 18 September 2026.' },
      { section: 'People', message: 'Please confirm Daniel Osei’s date of birth.' },
    ],
    people: [ANDREW_DIRECTOR, DANIEL_OSEI],
    identity: verifiedPassport('2026-11-02T16:00:00Z'),
    // Older than the date Nadia asks for in Documents: 18 September 2026.
    documents: withOldProof(fintechDocuments('2026-11-02T16:00:00Z'), '2026-08-28'),
    declarations: ALL_DECLARED,
  },
  {
    ...ANDREWS,
    id: MU,
    reference: 'APP-2026-0457',
    entityName: 'Mu Trading',
    kind: 'Private limited company',
    entityType: PRIVATE_LIMITED,
    // Left empty for the demo's first journey: find Mu Trading on Companies House.
    companyDetails: {},
    businessProfile: MU_PROFILE,
    status: 'Draft',
    startedAt: '2026-11-21T14:00:00Z',
    savedAt: '2026-12-11T15:02:00Z',
    sections: sectionsWith([
      'Complete',
      'Not started',
      'Complete',
      'In progress',
      'In progress',
      'Not started',
      'Not started',
    ]),
    requests: [],
    people: MU_PEOPLE,
    identity: MU_IDENTITY,
    // Empty, as on the overview board: the first journey uploads them.
    documents: NO_DOCUMENTS,
    declarations: NO_DECLARATIONS,
  },
  {
    ...ANDREWS,
    id: KAPPA,
    reference: 'APP-2026-0431',
    entityName: 'Kappa Logistics',
    kind: 'Private limited company',
    entityType: PRIVATE_LIMITED,
    companyDetails: {
      ...seededCompanyDetails('11208456', {
        tradingName: 'Kappa Logistics',
        website: 'https://kappalogistics.co.uk',
        phoneNumber: '161 496 0457',
      }),
      // Not the register's Unit 3: the mismatch the reviewer finds (canvas CmpEvidence).
      registeredAddress: 'Unit 5, Trafford Park, Manchester, M17 1SN, United Kingdom',
    },
    businessProfile: ukProfile(
      'We run same-day freight between warehouses in the North West.',
      'Logistics and transport',
    ),
    status: 'In review',
    startedAt: '2026-11-03T10:00:00Z',
    savedAt: '2026-12-08T09:00:00Z',
    sectionsFinishedAt: '2026-11-18T15:00:00Z',
    submittedAt: '2026-12-08T09:00:00Z',
    reviewStartedAt: '2026-12-10T09:15:00Z',
    reviewer: 'Nadia Karim',
    sections: ALL_COMPLETE,
    requests: [],
    people: [ANDREW_DIRECTOR],
    identity: verifiedPassport('2026-11-18T15:00:00Z'),
    // The canvas's (CmpDocs): dated 02/09/26, more than 3 months old.
    documents: withOldProof(companyDocuments('2026-11-18T15:00:00Z'), '2026-09-02'),
    declarations: ALL_DECLARED,
  },
  closed({
    id: THETA,
    reference: 'APP-2026-0388',
    entityName: 'Theta Group',
    status: 'Approved',
    decidedAt: '2026-11-02T11:00:00Z',
    companyNumber: '10564233',
    website: 'https://thetagroup.co.uk',
    phoneNumber: '161 496 0381',
  }),
  closed({
    id: NU,
    reference: 'APP-2026-0409',
    entityName: 'Nu Ventures',
    status: 'Rejected',
    decidedAt: '2026-11-28T12:00:00Z',
    rejectionReason: 'We couldn’t verify the source of funds. This decision is final.',
    // The canvas's overview board (Rejected).
    sectionsFinishedAt: '2026-10-20T15:00:00Z',
    submittedAt: '2026-11-04T09:00:00Z',
    reviewStartedAt: '2026-11-06T10:00:00Z',
    companyNumber: '12890417',
    website: 'https://nuventures.com',
    phoneNumber: '20 7946 0544',
  }),
  closed({
    id: BETA,
    reference: 'APP-2025-0214',
    entityName: 'Beta Industries',
    status: 'Approved',
    decidedAt: '2025-06-18T10:00:00Z',
    companyNumber: '08814552',
    website: 'https://betaindustries.co.uk',
    phoneNumber: '121 496 0219',
  }),
  closed({
    id: ACME,
    reference: 'APP-2024-0087',
    entityName: 'Acme Corp',
    status: 'Approved',
    decidedAt: '2024-04-03T10:00:00Z',
    companyNumber: '07340981',
    website: 'https://acmecorp.co.uk',
    phoneNumber: '20 7946 0100',
  }),
  // Sam's first application, started when he signed up: nothing filled in yet.
  {
    ...newDraft({
      id: NORTHLIGHT,
      reference: 'APP-2026-0466',
      entityName: 'Northlight Studio',
      startedAt: '2026-12-14T10:30:00Z',
    }),
    userId: SAM_ID,
  },
  // Other clients': only compliance sees them.
  RHO,
  SIGMA,
  OMICRON,
  ...DECIDED_ELSEWHERE.map(decidedElsewhere),
]
