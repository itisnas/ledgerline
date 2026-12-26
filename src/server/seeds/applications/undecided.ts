import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import type { StoredApplication } from '../../store/db'
import { seededCompanyDetails } from '../companies-house'
import {
  ALL_COMPLETE,
  clientDirector,
  companyDocuments,
  fintechDocuments,
  OTHER_CLIENTS,
  PRIVATE_LIMITED,
  ukProfile,
  verifiedPassport,
} from './builders'

/** Rho Analytics: in review with Owen, resubmitted after he asked about its volumes (canvas CmpResubmitted). */
export const RHO: StoredApplication = {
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
export const SIGMA: StoredApplication = {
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
export const OMICRON: StoredApplication = {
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
