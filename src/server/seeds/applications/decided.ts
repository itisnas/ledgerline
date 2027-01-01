import { APPLICATION_STATUS, ENTITY_KIND, INDUSTRY, type ApplicationStatus } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import type { StoredApplication } from '../../store/db'
import { seededCompanyDetails } from '../companies-house'
import type { DecidedElsewhere } from '../other-clients'
import {
  ALL_COMPLETE,
  ANDREW_DIRECTOR,
  ANDREWS,
  clientDirector,
  companyDocuments,
  otherClients,
  PRIVATE_LIMITED,
  ukProfile,
  verifiedPassport,
} from './builders'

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

export function closed({ companyNumber, website, phoneNumber, ...application }: Decided): StoredApplication {
  return {
    ...ANDREWS,
    ...application,
    kind: ENTITY_KIND.private_limited_company,
    entityType: PRIVATE_LIMITED,
    companyDetails: seededCompanyDetails(companyNumber, { tradingName: application.entityName, website, phoneNumber }),
    businessProfile: ukProfile(
      `${application.entityName} sells to businesses across the UK.`,
      INDUSTRY.wholesale_trade,
    ),
    startedAt: application.decidedAt,
    savedAt: application.decidedAt,
    // Approved before going live took 5 seconds, so live from the decision; without it the live screen would wait forever.
    liveAt: application.status === APPLICATION_STATUS.approved ? application.decidedAt : undefined,
    sections: ALL_COMPLETE,
    requests: [],
    people: [ANDREW_DIRECTOR],
    identity: verifiedPassport(application.decidedAt),
    documents: companyDocuments(application.decidedAt),
    declarations: ALL_DECLARED,
  }
}

/** Another client's decided application, for the console's Decided tab: submitted and reviewed in the days before. */
export function decidedElsewhere({ town, risk: _risk, reviewer, ...application }: DecidedElsewhere): StoredApplication {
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
    ...otherClients(application.id),
    reviewer,
    people: [clientDirector('Alex', 'Morgan', `alex@${application.id}.co.uk`)],
    businessProfile: ukProfile(`${application.entityName} serves customers around ${town}.`, INDUSTRY.wholesale_trade),
  }
}
