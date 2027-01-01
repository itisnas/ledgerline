import { APPLICATION_STATUS } from '@/contract'
import { newDraft } from '@/domain/onboarding/applications'
import type { StoredApplication } from '../store/db'
import { closed, decidedElsewhere } from './applications/decided'
import { KAPPA_LOGISTICS } from './applications/kappa-logistics'
import { LAMBDA_PAY } from './applications/lambda-pay'
import { MU_TRADING } from './applications/mu-trading'
import { OMICRON, RHO, SIGMA } from './applications/undecided'
import { ACME, BETA, NORTHLIGHT, NU, THETA } from './entity-ids'
import { DECIDED_ELSEWHERE } from './other-clients'
import { SAM_ID } from './user-ids'

/** Sam's first application, started when he signed up: nothing filled in yet. */
const NORTHLIGHT_STUDIO: StoredApplication = {
  ...newDraft({
    id: NORTHLIGHT,
    reference: 'APP-2026-0466',
    entityName: 'Northlight Studio',
    startedAt: '2026-12-14T10:30:00Z',
  }),
  userId: SAM_ID,
}

/** The canvas's Applications page: open ones by who they wait on, then closed ones. Then Sam's. */
export const SEED_APPLICATIONS: StoredApplication[] = [
  LAMBDA_PAY,
  MU_TRADING,
  KAPPA_LOGISTICS,
  closed({
    id: THETA,
    reference: 'APP-2026-0388',
    entityName: 'Theta Group',
    status: APPLICATION_STATUS.approved,
    decidedAt: '2026-11-02T11:00:00Z',
    companyNumber: '10564233',
    website: 'https://thetagroup.co.uk',
    phoneNumber: '161 496 0381',
  }),
  closed({
    id: NU,
    reference: 'APP-2026-0409',
    entityName: 'Nu Ventures',
    status: APPLICATION_STATUS.rejected,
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
    status: APPLICATION_STATUS.approved,
    decidedAt: '2025-06-18T10:00:00Z',
    companyNumber: '08814552',
    website: 'https://betaindustries.co.uk',
    phoneNumber: '121 496 0219',
  }),
  closed({
    id: ACME,
    reference: 'APP-2024-0087',
    entityName: 'Acme Corp',
    status: APPLICATION_STATUS.approved,
    decidedAt: '2024-04-03T10:00:00Z',
    companyNumber: '07340981',
    website: 'https://acmecorp.co.uk',
    phoneNumber: '20 7946 0100',
  }),
  NORTHLIGHT_STUDIO,
  // Other clients': only compliance sees them.
  RHO,
  SIGMA,
  OMICRON,
  ...DECIDED_ELSEWHERE.map(decidedElsewhere),
]
