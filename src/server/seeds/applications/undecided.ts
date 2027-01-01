import {
  APPLICATION_STATUS,
  BUSINESS_KIND,
  COUNTRY,
  ENTITY_KIND,
  INDUSTRY,
  LICENCE_TYPE,
  MONTHLY_VOLUME,
  REGULATOR,
} from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import type { StoredApplication } from '../../store/db'
import { seededCompanyDetails } from '../companies-house'
import {
  ALL_COMPLETE,
  clientDirector,
  companyDocuments,
  fintechDocuments,
  otherClients,
  PRIVATE_LIMITED,
  ukProfile,
  verifiedPassport,
} from './builders'

/** Rho Analytics: in review with Owen, resubmitted after he asked about its volumes (canvas CmpResubmitted). */
export const RHO: StoredApplication = {
  ...otherClients('rho'),
  reference: 'APP-2026-0438',
  entityName: 'Rho Analytics',
  kind: ENTITY_KIND.private_limited_company,
  entityType: PRIVATE_LIMITED,
  companyDetails: seededCompanyDetails('12480733', {
    tradingName: 'Rho Analytics',
    website: 'https://rhoanalytics.io',
    phoneNumber: '20 7946 0438',
  }),
  // The one field Rho changed when it resubmitted: 100k–500k before.
  businessProfile: {
    ...ukProfile('We build demand-forecasting software for retailers.', INDUSTRY.technology_and_software),
    monthlyVolume: MONTHLY_VOLUME['500k_to_2m'],
  },
  status: APPLICATION_STATUS.in_review,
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
export const SIGMA: StoredApplication = {
  ...otherClients('sigma'),
  reference: 'APP-2026-0444',
  entityName: 'Sigma Remit',
  kind: ENTITY_KIND.fintech_e_money_institution,
  entityType: {
    business: BUSINESS_KIND.fintech,
    licenceType: LICENCE_TYPE.e_money_institution,
    regulator: REGULATOR.fca,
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
    ...ukProfile('We send money home for workers in the UK, mostly to the Gulf.', INDUSTRY.financial_services),
    countries: [COUNTRY.GB, COUNTRY.AE],
    monthlyVolume: MONTHLY_VOLUME['500k_to_2m'],
  },
  status: APPLICATION_STATUS.submitted,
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
export const OMICRON: StoredApplication = {
  ...otherClients('omicron'),
  reference: 'APP-2026-0449',
  entityName: 'Omicron Freight',
  kind: ENTITY_KIND.private_limited_company,
  entityType: PRIVATE_LIMITED,
  companyDetails: seededCompanyDetails('12650318', {
    tradingName: 'Omicron Freight',
    website: 'https://omicronfreight.co.uk',
    phoneNumber: '1394 496 0449',
  }),
  businessProfile: ukProfile(
    'We move containers from Felixstowe to warehouses across the Midlands.',
    INDUSTRY.logistics_and_transport,
  ),
  status: APPLICATION_STATUS.submitted,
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
