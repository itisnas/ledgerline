import type { StoredReview } from '../store/db'
import { DECIDED_ELSEWHERE } from './other-clients'

/** Compliance's own record of each submitted application (spec: seed data for the console). */
export const SEED_REVIEWS: StoredReview[] = [
  { applicationId: 'lambda', risk: 'Low', changedFields: [] },
  { applicationId: 'kappa', risk: 'Medium', changedFields: [] },
  { applicationId: 'rho', risk: 'Low', resubmittedAt: '2026-12-14T16:20:00Z', changedFields: ['Monthly volume'] },
  { applicationId: 'sigma', risk: 'High', changedFields: [] },
  { applicationId: 'omicron', risk: 'Low', changedFields: [] },
  { applicationId: 'theta', risk: 'Low', changedFields: [] },
  { applicationId: 'nu', risk: 'High', changedFields: [] },
  { applicationId: 'beta', risk: 'Low', changedFields: [] },
  { applicationId: 'acme', risk: 'Low', changedFields: [] },
  ...DECIDED_ELSEWHERE.map(({ id, risk }) => ({ applicationId: id, risk, changedFields: [] })),
]
