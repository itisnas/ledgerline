import type { QueueItem } from '@/contract'
import { NADIA, OWEN } from '@/server/seeds/user-ids'

export const NOW = new Date('2026-12-15T12:00:00Z')

export const BASE: QueueItem = {
  id: 'x',
  reference: 'APP-2026-0001',
  entityName: 'X',
  risk: 'low',
  status: 'submitted',
  submittedAt: '2026-12-14T09:00:00Z',
  openRequests: 0,
  changedFields: 0,
}

export const KAPPA: QueueItem = {
  ...BASE,
  entityName: 'Kappa',
  status: 'in_review',
  reviewer: NADIA,
  submittedAt: '2026-12-08T09:00:00Z',
}
export const RHO: QueueItem = {
  ...BASE,
  entityName: 'Rho',
  status: 'in_review',
  reviewer: OWEN,
  submittedAt: '2026-12-10T10:00:00Z',
}
export const LAMBDA: QueueItem = {
  ...BASE,
  entityName: 'Lambda Pay',
  status: 'more_information_needed',
  reviewer: NADIA,
  infoRequestedAt: '2026-12-12T11:30:00Z',
}
export const SIGMA: QueueItem = { ...BASE, entityName: 'Sigma', submittedAt: '2026-12-10T17:45:00Z' }
export const OMICRON: QueueItem = { ...BASE, entityName: 'Omicron', submittedAt: '2026-12-14T11:00:00Z' }
export const APPROVED: QueueItem = { ...BASE, status: 'approved', reviewer: NADIA, decidedAt: '2026-12-14T10:00:00Z' }
const REJECTED: QueueItem = { ...BASE, status: 'rejected', reviewer: NADIA, decidedAt: '2026-12-10T11:00:00Z' }
const LAST_MONTH: QueueItem = { ...BASE, status: 'approved', decidedAt: '2026-11-01T10:00:00Z' }
export const QUEUE = [KAPPA, RHO, LAMBDA, SIGMA, OMICRON, APPROVED, REJECTED, LAST_MONTH]
