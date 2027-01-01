import {
  SECTION,
  APPLICATION_STATUS,
  ID_CHECK_STATUS,
  SECTION_STATUS,
  BUSINESS_KIND,
  ENTITY_KIND,
  INDUSTRY,
  LICENCE_TYPE,
  PERSON_ROLE,
  REGULATOR,
  type ApplicationPerson,
} from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { FINDINGS } from '@/domain/onboarding/id-checks'
import type { StoredApplication } from '../../store/db'
import { seededCompanyDetails } from '../companies-house'
import { LAMBDA } from '../entity-ids'
import { DANIEL } from '../person-ids'
import {
  ANDREW_DIRECTOR,
  ANDREWS,
  fintechDocuments,
  sectionsWith,
  SOMEONE_ELSE,
  ukProfile,
  verifiedPassport,
  withOldProof,
} from './builders'

const DANIEL_OSEI: ApplicationPerson = {
  ...SOMEONE_ELSE,
  id: DANIEL,
  roles: [PERSON_ROLE.director, PERSON_ROLE.owner],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1984-11-07',
  email: 'daniel.osei@lambdapay.io',
  mobileNumber: '7700 900918',
  homeAddress: '12 Mare Street, London E8 4RP',
  ownership: 25,
  idCheck: ID_CHECK_STATUS.verified,
  idCheckChangedAt: '2026-11-01T12:00:00Z',
  ...FINDINGS.verified,
}

/** Lambda Pay: a fintech sent back for more information (canvas, the overview board). */
export const LAMBDA_PAY: StoredApplication = {
  ...ANDREWS,
  id: LAMBDA,
  reference: 'APP-2026-0422',
  entityName: 'Lambda Pay',
  kind: ENTITY_KIND.fintech_payment_institution,
  // The canvas's Entity type board, Fintech variant.
  entityType: {
    business: BUSINESS_KIND.fintech,
    licenceType: LICENCE_TYPE.payment_institution,
    regulator: REGULATOR.fca,
    licenceNumber: '931452',
    holdsClientMoney: true,
  },
  companyDetails: seededCompanyDetails('13377120', {
    tradingName: 'Lambda Pay',
    website: 'https://lambdapay.io',
    phoneNumber: '20 7946 0870',
  }),
  businessProfile: ukProfile('We process card and bank payments for online shops.', INDUSTRY.financial_services),
  status: APPLICATION_STATUS.more_information_needed,
  startedAt: '2026-10-20T10:00:00Z',
  savedAt: '2026-12-12T11:42:00Z',
  sectionsFinishedAt: '2026-11-02T16:00:00Z',
  submittedAt: '2026-12-01T09:00:00Z',
  reviewStartedAt: '2026-12-03T10:00:00Z',
  infoRequestedAt: '2026-12-12T11:30:00Z',
  // The canvas's overview board (More information needed): Nadia Karim sent the requests.
  reviewer: 'Nadia Karim',
  sections: sectionsWith([
    SECTION_STATUS.complete,
    SECTION_STATUS.complete,
    SECTION_STATUS.complete,
    SECTION_STATUS.action_required,
    SECTION_STATUS.complete,
    SECTION_STATUS.action_required,
    SECTION_STATUS.complete,
  ]),
  requests: [
    { section: SECTION.documents, message: 'Upload a proof of address dated after 18 September 2026.' },
    { section: SECTION.people, message: 'Please confirm Daniel Osei’s date of birth.' },
  ],
  people: [ANDREW_DIRECTOR, DANIEL_OSEI],
  identity: verifiedPassport('2026-11-02T16:00:00Z'),
  // Older than the date Nadia asks for in Documents: 18 September 2026.
  documents: withOldProof(fintechDocuments('2026-11-02T16:00:00Z'), '2026-08-28'),
  declarations: ALL_DECLARED,
}
