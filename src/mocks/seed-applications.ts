import { seededCompanyDetails } from './seed-companies-house'
import {
  DEMO_EMAIL,
  SectionName,
  type Application,
  type ApplicationPerson,
  type ApplicationStatus,
  type BusinessProfileAnswers,
  type Industry,
  type SectionStatus,
} from '@/api/contract'
import { ANDREW_ID } from './user-ids'

/** An ID check whose link has been sent: when the person finishes it, and how it ends (Demo controls). */
export type PendingCheck = { endsAt: number; outcome: 'Verified' | 'Failed' }

/** A person as stored: with their ID check's end, while it is under way. */
export type StoredPerson = ApplicationPerson & { pendingCheck?: PendingCheck }

/** An application as stored: with the one user who sees it. */
export type StoredApplication = Application & { userId: string; people: StoredPerson[] }

/** Every client's onboarding contact (spec: onboarding overview). */
export const ONBOARDING_CONTACT = { name: 'Elena Varga', email: 'onboarding@ledgerline.io', phone: '+44 20 7946 0321' }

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
/** Andrew as a person on his applications: he verifies his own identity in Section 5. */
const ANDREW = {
  id: 'andrew',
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
    id: 'kenji',
    isYou: false,
    roles: ['Director', 'Owner'],
    firstName: 'Kenji',
    lastName: 'Mori',
    dateOfBirth: '1981-08-14',
    nationality: 'Japan',
    email: 'kenji.mori@mutrading.co.uk',
    mobileCode: '+44',
    mobileNumber: '7700 900233',
    homeAddress: '8 Cleveland Square, London W2 6DH',
    ownership: 60,
    idCheck: 'Verified',
    idCheckChangedAt: '2026-12-02T10:15:00Z',
  },
  {
    id: 'amara',
    isYou: false,
    roles: ['Director', 'Owner', 'Signatory'],
    firstName: 'Amara',
    lastName: 'Kowalski',
    dateOfBirth: '1987-05-02',
    nationality: 'United Kingdom',
    email: 'amara.kowalski@mutrading.co.uk',
    mobileCode: '+44',
    mobileNumber: '7700 900561',
    homeAddress: '41 Albion Street, Leeds LS1 6HX',
    ownership: 40,
    idCheck: 'Link sent',
    idCheckChangedAt: '2026-12-12T09:00:00Z',
  },
  {
    id: 'ben',
    isYou: false,
    roles: ['Signatory'],
    firstName: 'Ben',
    lastName: 'Adeyemi',
    dateOfBirth: '1990-01-19',
    nationality: 'United Kingdom',
    email: 'ben.adeyemi@mutrading.co.uk',
    mobileCode: '+44',
    mobileNumber: '7700 900744',
    homeAddress: '3 Canal Street, Manchester M1 3HE',
    idCheck: 'Not sent',
  },
]

const DANIEL_OSEI: ApplicationPerson = {
  id: 'daniel',
  isYou: false,
  roles: ['Director', 'Owner'],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1984-11-07',
  nationality: 'United Kingdom',
  email: 'daniel.osei@lambdapay.io',
  mobileCode: '+44',
  mobileNumber: '7700 900918',
  homeAddress: '12 Mare Street, London E8 4RP',
  ownership: 25,
  idCheck: 'Verified',
  idCheckChangedAt: '2026-11-01T12:00:00Z',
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
}

function closed({ companyNumber, website, phoneNumber, ...application }: Decided): StoredApplication {
  return {
    ...application,
    kind: 'Private limited company',
    entityType: PRIVATE_LIMITED,
    companyDetails: seededCompanyDetails(companyNumber, { tradingName: application.entityName, website, phoneNumber }),
    businessProfile: ukProfile(`${application.entityName} sells to businesses across the UK.`, 'Wholesale trade'),
    startedAt: application.decidedAt,
    savedAt: application.decidedAt,
    sections: ALL_COMPLETE,
    requests: [],
    people: [ANDREW_DIRECTOR],
    contact: ONBOARDING_CONTACT,
    userId: ANDREW_ID,
  }
}

/** The canvas's Applications page: open ones by who they wait on, then closed ones. */
export const SEED_APPLICATIONS: StoredApplication[] = [
  {
    id: 'lambda',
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
    companyDetails: seededCompanyDetails('13377120', { tradingName: 'Lambda Pay', website: 'https://lambdapay.io', phoneNumber: '20 7946 0870' }),
    businessProfile: ukProfile('We process card and bank payments for online shops.', 'Financial services'),
    status: 'More information needed',
    startedAt: '2026-10-20T10:00:00Z',
    savedAt: '2026-12-12T11:42:00Z',
    sectionsFinishedAt: '2026-11-02T16:00:00Z',
    submittedAt: '2026-12-01T09:00:00Z',
    reviewStartedAt: '2026-12-03T10:00:00Z',
    infoRequestedAt: '2026-12-12T11:30:00Z',
    reviewer: 'Owen Price',
    sections: sectionsWith(['Complete', 'Complete', 'Complete', 'Action required', 'Complete', 'Action required', 'Complete']),
    requests: [
      { section: 'Documents', message: 'Upload a proof of address dated after 18 September 2026.' },
      { section: 'People', message: 'Please confirm Daniel Osei’s date of birth.' },
    ],
    people: [ANDREW_DIRECTOR, DANIEL_OSEI],
    contact: ONBOARDING_CONTACT,
    userId: ANDREW_ID,
  },
  {
    id: 'mu',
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
    sections: sectionsWith(['Complete', 'Not started', 'Complete', 'In progress', 'In progress', 'Not started', 'Not started']),
    requests: [],
    people: MU_PEOPLE,
    contact: ONBOARDING_CONTACT,
    userId: ANDREW_ID,
  },
  {
    id: 'kappa',
    reference: 'APP-2026-0431',
    entityName: 'Kappa Logistics',
    kind: 'Private limited company',
    entityType: PRIVATE_LIMITED,
    companyDetails: seededCompanyDetails('11208456', { tradingName: 'Kappa Logistics', website: 'https://kappalogistics.co.uk', phoneNumber: '161 496 0457' }),
    businessProfile: ukProfile('We run same-day freight between warehouses in the North West.', 'Logistics and transport'),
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
    contact: ONBOARDING_CONTACT,
    userId: ANDREW_ID,
  },
  closed({
    id: 'theta',
    reference: 'APP-2026-0388',
    entityName: 'Theta Group',
    status: 'Approved',
    decidedAt: '2026-11-02T11:00:00Z',
    companyNumber: '10564233',
    website: 'https://thetagroup.co.uk',
    phoneNumber: '161 496 0381',
  }),
  closed({
    id: 'nu',
    reference: 'APP-2026-0409',
    entityName: 'Nu Ventures',
    status: 'Rejected',
    decidedAt: '2026-11-28T12:00:00Z',
    rejectionReason: 'We couldn’t verify the source of funds. This decision is final.',
    companyNumber: '12890417',
    website: 'https://nuventures.com',
    phoneNumber: '20 7946 0544',
  }),
  closed({
    id: 'beta',
    reference: 'APP-2025-0214',
    entityName: 'Beta Industries',
    status: 'Approved',
    decidedAt: '2025-06-18T10:00:00Z',
    companyNumber: '08814552',
    website: 'https://betaindustries.co.uk',
    phoneNumber: '121 496 0219',
  }),
  closed({
    id: 'acme',
    reference: 'APP-2024-0087',
    entityName: 'Acme Corp',
    status: 'Approved',
    decidedAt: '2024-04-03T10:00:00Z',
    companyNumber: '07340981',
    website: 'https://acmecorp.co.uk',
    phoneNumber: '20 7946 0100',
  }),
]

/** A reference for a new application, e.g. "APP-2026-0466". */
export function newReference(now: string) {
  return `APP-${now.slice(0, 4)}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`
}

type NewApplication = { id: string; reference: string; entityName: string; userId: string; startedAt: string }

/** A new Draft: nothing filled in yet, not even the entity type. */
export function newApplication(fields: NewApplication): StoredApplication {
  return {
    ...fields,
    savedAt: fields.startedAt,
    entityType: {},
    companyDetails: {},
    businessProfile: {},
    status: 'Draft',
    sections: allSections('Not started'),
    requests: [],
    people: [],
    contact: ONBOARDING_CONTACT,
  }
}
