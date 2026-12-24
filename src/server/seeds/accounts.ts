import { DEMO_EMAIL, type Entity, type Me } from '@/contract'
import type { StoredActivity, StoredEntity } from '../store/db'
import { ANDREW_ID, SAM_ID } from './user-ids'
import {
  ACME,
  BETA,
  DELTA,
  EPSILON,
  ETA,
  GAMMA,
  IOTA,
  KAPPA,
  LAMBDA,
  MU,
  NORTHLIGHT,
  NU,
  THETA,
  ZETA,
} from './entity-ids'

/** The spec's demo users: Andrew and Sam are clients, Nadia and Owen are compliance. */
export const SEED_USERS: Me[] = [
  { id: ANDREW_ID, name: 'Andrew Mensah', email: DEMO_EMAIL.andrew, phone: '+44 7700 900482', kind: 'client' },
  { id: 'u-nadia', name: 'Nadia Karim', email: DEMO_EMAIL.nadia, kind: 'compliance', title: 'Compliance lead' },
  { id: 'u-owen', name: 'Owen Price', email: DEMO_EMAIL.owen, kind: 'compliance', title: 'Compliance analyst' },
  { id: SAM_ID, name: 'Sam Patel', email: DEMO_EMAIL.sam, phone: '+44 7700 900318', kind: 'client' },
]

/**
 * Andrew's entities: the spec's seed table, in the global dashboard's order: live, then applications, then inactive.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
const ANDREW_ENTITIES: Entity[] = [
  { id: ACME, name: 'Acme Corp', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-14T09:42:00Z' },
  { id: BETA, name: 'Beta Industries', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z' },
  { id: GAMMA, name: 'Gamma Services', type: 'Sub-account', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z', parentId: BETA, purpose: 'Client funds' },
  { id: EPSILON, name: 'Epsilon Systems', type: 'Fintech', status: 'Active', role: 'Viewer', updatedAt: '2026-12-12T10:05:00Z' },
  { id: ZETA, name: 'Zeta Holdings', type: 'Fund', status: 'Active', role: 'Viewer', updatedAt: '2026-12-09T14:20:00Z' },
  { id: THETA, name: 'Theta Group', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-11-02T11:00:00Z' },
  { id: KAPPA, name: 'Kappa Logistics', type: 'Company', status: 'In review', role: 'Administrator', updatedAt: '2026-12-10T09:15:00Z' },
  { id: LAMBDA, name: 'Lambda Pay', type: 'Fintech', status: 'More information needed', role: 'Administrator', updatedAt: '2026-12-12T11:30:00Z' },
  { id: MU, name: 'Mu Trading', type: 'Company', status: 'Draft', role: 'Administrator', updatedAt: '2026-12-11T15:02:00Z' },
  { id: NU, name: 'Nu Ventures', type: 'Company', status: 'Rejected', role: 'Administrator', updatedAt: '2026-11-28T12:00:00Z' },
  { id: DELTA, name: 'Delta Solutions', type: 'Company', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-30T12:00:00Z' },
  { id: ETA, name: 'Eta Enterprises', type: 'LLP', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-24T12:00:00Z' },
  { id: IOTA, name: 'Iota Investments', type: 'Fund', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-12T12:00:00Z' },
]

export const SEED_ENTITIES: StoredEntity[] = [
  ...ANDREW_ENTITIES.map((entity) => ({ ...entity, userId: ANDREW_ID })),
  {
    id: NORTHLIGHT,
    name: 'Northlight Studio',
    status: 'Draft',
    role: 'Administrator',
    updatedAt: '2026-12-14T10:30:00Z',
    userId: SAM_ID,
  },
]

/** The canvas's Recent activity, plus one older event that the newest 8 leave out. */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_ACTIVITY: StoredActivity[] = [
  { id: 'ev-1', entityId: ACME, message: 'Payment PAY-10477 failed · Beneficiary account closed', at: '2026-12-14T09:41:00Z', tone: 'danger' },
  { id: 'ev-2', entityId: ACME, message: 'Sara Okafor submitted PAY-10482 for approval', at: '2026-12-14T08:22:00Z', tone: 'warning' },
  { id: 'ev-3', entityId: ACME, message: 'Trade TRD-5521 settled · 63,580.00 USD', at: '2026-12-14T08:05:00Z', tone: 'done' },
  { id: 'ev-4', entityId: BETA, message: 'Gamma Services received 42,000.00 EUR', at: '2026-12-13T16:10:00Z', tone: 'done' },
  { id: 'ev-5', entityId: LAMBDA, message: 'Compliance asked Lambda Pay for 2 more items', at: '2026-12-12T11:30:00Z', tone: 'warning' },
  { id: 'ev-6', entityId: MU, message: 'Mu Trading saved “Business profile”', at: '2026-12-11T15:02:00Z', tone: 'neutral' },
  { id: 'ev-7', entityId: KAPPA, message: 'Kappa Logistics went into compliance review', at: '2026-12-10T09:15:00Z', tone: 'info' },
  { id: 'ev-8', entityId: ZETA, message: 'November statement ready for Zeta Holdings', at: '2026-12-01T06:00:00Z', tone: 'neutral' },
  { id: 'ev-9', entityId: DELTA, message: 'Delta Solutions was closed', at: '2026-10-30T12:00:00Z', tone: 'neutral' },
]
