import {
  APPLICATION_STATUS,
  IDENTITY_CHECK,
  ID_CHECK_STATUS,
  SECTION_STATUS,
  COUNTRY,
  ENTITY_KIND,
  FUNDS_SOURCE,
  IDENTITY_DOCUMENT,
  INDUSTRY,
  MONTHLY_VOLUME,
  PAYMENTS_PER_MONTH,
  PAYMENT_PURPOSE,
  PERSON_ROLE,
  type ApplicationPerson,
  type BusinessProfileAnswers,
  type Identity,
} from '@/contract'
import { NO_DECLARATIONS } from '@/domain/onboarding/declarations'
import { NO_DOCUMENTS } from '@/domain/onboarding/documents'
import { FINDINGS } from '@/domain/onboarding/id-checks'
import type { StoredApplication } from '../../store/db'
import { MU } from '../entity-ids'
import { AMARA, BEN, KENJI } from '../person-ids'
import { ANDREW, ANDREWS, PRIVATE_LIMITED, sectionsWith, SOMEONE_ELSE } from './builders'

/** Mu Trading's people, as on the canvas (OnbS4People). */
const MU_PEOPLE: ApplicationPerson[] = [
  {
    ...ANDREW,
    roles: [PERSON_ROLE.director, PERSON_ROLE.signatory],
    idCheck: ID_CHECK_STATUS.in_progress,
    idCheckChangedAt: '2026-12-14T08:30:00Z',
  },
  {
    ...SOMEONE_ELSE,
    id: KENJI,
    roles: [PERSON_ROLE.director, PERSON_ROLE.owner],
    firstName: 'Kenji',
    lastName: 'Mori',
    dateOfBirth: '1981-08-14',
    nationality: COUNTRY.JP,
    email: 'kenji.mori@mutrading.co.uk',
    mobileNumber: '7700 900233',
    homeAddress: '8 Cleveland Square, London W2 6DH',
    ownership: 60,
    idCheck: ID_CHECK_STATUS.verified,
    idCheckChangedAt: '2026-12-02T10:15:00Z',
    ...FINDINGS.verified,
  },
  {
    ...SOMEONE_ELSE,
    id: AMARA,
    roles: [PERSON_ROLE.director, PERSON_ROLE.owner, PERSON_ROLE.signatory],
    firstName: 'Amara',
    lastName: 'Kowalski',
    dateOfBirth: '1987-05-02',
    email: 'amara.kowalski@mutrading.co.uk',
    mobileNumber: '7700 900561',
    homeAddress: '41 Albion Street, Leeds LS1 6HX',
    ownership: 40,
    idCheck: ID_CHECK_STATUS.link_sent,
    idCheckChangedAt: '2026-12-12T09:00:00Z',
  },
  {
    ...SOMEONE_ELSE,
    id: BEN,
    roles: [PERSON_ROLE.signatory],
    firstName: 'Ben',
    lastName: 'Adeyemi',
    dateOfBirth: '1990-01-19',
    email: 'ben.adeyemi@mutrading.co.uk',
    mobileNumber: '7700 900744',
    homeAddress: '3 Canal Street, Manchester M1 3HE',
  },
]

/** Mu Trading's Business profile, as on the canvas (OnbS3Profile). */
const MU_PROFILE: BusinessProfileAnswers = {
  description:
    'We import kitchenware and small appliances from manufacturers in China and the UAE and sell them wholesale to independent retailers across the UK and Germany.',
  industry: INDUSTRY.wholesale_trade,
  fundsSource: FUNDS_SOURCE.trading_revenue,
  countries: [COUNTRY.GB, COUNTRY.DE, COUNTRY.CN, COUNTRY.AE, COUNTRY.US],
  currencies: ['GBP', 'EUR', 'USD', 'CNY', 'AED'],
  monthlyVolume: MONTHLY_VOLUME['100k_to_500k'],
  paymentsPerMonth: PAYMENTS_PER_MONTH['50_to_200'],
  purposes: [PAYMENT_PURPOSE.supplier_payments, PAYMENT_PURPOSE.customer_payments, PAYMENT_PURPOSE.currency_exchange],
}

/** Mu Trading's, as on the canvas (OnbS5Identity): his licence chosen, only its front uploaded so far. */
const MU_IDENTITY: Identity = {
  document: IDENTITY_DOCUMENT.driving_licence,
  front: { name: 'licence-front.jpg', size: 1_887_437 },
  check: IDENTITY_CHECK.not_submitted,
  checkChangedAt: '2026-12-14T08:30:00Z',
}

/** Mu Trading: the draft the demo's first journey finishes. */
export const MU_TRADING: StoredApplication = {
  ...ANDREWS,
  id: MU,
  reference: 'APP-2026-0457',
  entityName: 'Mu Trading',
  kind: ENTITY_KIND.private_limited_company,
  entityType: PRIVATE_LIMITED,
  // Left empty for the demo's first journey: find Mu Trading on Companies House.
  companyDetails: {},
  businessProfile: MU_PROFILE,
  status: APPLICATION_STATUS.draft,
  startedAt: '2026-11-21T14:00:00Z',
  savedAt: '2026-12-11T15:02:00Z',
  sections: sectionsWith([
    SECTION_STATUS.complete,
    SECTION_STATUS.not_started,
    SECTION_STATUS.complete,
    SECTION_STATUS.in_progress,
    SECTION_STATUS.in_progress,
    SECTION_STATUS.not_started,
    SECTION_STATUS.not_started,
  ]),
  requests: [],
  people: MU_PEOPLE,
  identity: MU_IDENTITY,
  // Empty, as on the overview board: the first journey uploads them.
  documents: NO_DOCUMENTS,
  declarations: NO_DECLARATIONS,
}
