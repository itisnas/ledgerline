import { APPLICATION_STATUS, ENTITY_KIND, INDUSTRY } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import type { StoredApplication } from '../../store/db'
import { seededCompanyDetails } from '../companies-house'
import { KAPPA } from '../entity-ids'
import {
  ALL_COMPLETE,
  ANDREW_DIRECTOR,
  ANDREWS,
  companyDocuments,
  PRIVATE_LIMITED,
  ukProfile,
  verifiedPassport,
  withOldProof,
} from './builders'

/** Kappa Logistics: in review with Nadia, its address not the register's (canvas CmpEvidence). */
export const KAPPA_LOGISTICS: StoredApplication = {
  ...ANDREWS,
  id: KAPPA,
  reference: 'APP-2026-0431',
  entityName: 'Kappa Logistics',
  kind: ENTITY_KIND.private_limited_company,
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
    INDUSTRY.logistics_and_transport,
  ),
  status: APPLICATION_STATUS.in_review,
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
}
