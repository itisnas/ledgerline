import { DEMO_EMAIL, type ActivityTone, type DemoHealth, type DemoSettings, type Entity, type Me } from '@/api/contract'
import { newApplication, SEED_APPLICATIONS, type StoredApplication } from './seed-applications'
import { ANDREW_ID, SAM_ID } from './user-ids'

export const DB_KEY = 'ledgerline-db-v1'
/** The shape's version, stored inside it; the key keeps its name so old databases are found and replaced. */
const DB_VERSION = 8

type StoredResponse = { status: number; body: unknown }

/** An activity event as stored: by entity id, so a renamed entity shows its new name. */
export type StoredActivity = { id: string; entityId: string; message: string; at: string; tone: ActivityTone }

/** An entity as stored: with the one user who sees it. */
export type StoredEntity = Entity & { userId: string }

/** Signed up, waiting for the email code. Nothing is created until the code is entered. */
export type PendingSignUp = { name: string; email: string; phone: string }

export type Db = {
  version: typeof DB_VERSION
  seededAt: string
  sessionUserId: string | null
  /** Signed in with a password, waiting for the code. */
  pendingSignInUserId: string | null
  pendingSignUp: PendingSignUp | null
  users: Me[]
  entities: StoredEntity[]
  applications: StoredApplication[]
  activity: StoredActivity[]
  health: DemoHealth
  demo: DemoSettings
  /** Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: Record<string, StoredResponse>
}


/** Andrew's entities: the spec's seed table, in the global dashboard's order: live, then applications, then inactive. */
const ANDREW_ENTITIES: Entity[] = [
  { id: 'acme', name: 'Acme Corp', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-14T09:42:00Z' },
  { id: 'beta', name: 'Beta Industries', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z' },
  { id: 'gamma', name: 'Gamma Services', type: 'Sub-account', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z', parentId: 'beta' },
  { id: 'epsilon', name: 'Epsilon Systems', type: 'Fintech', status: 'Active', role: 'Viewer', updatedAt: '2026-12-12T10:05:00Z' },
  { id: 'zeta', name: 'Zeta Holdings', type: 'Fund', status: 'Active', role: 'Viewer', updatedAt: '2026-12-09T14:20:00Z' },
  { id: 'theta', name: 'Theta Group', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-11-02T11:00:00Z' },
  { id: 'kappa', name: 'Kappa Logistics', type: 'Company', status: 'In review', role: 'Administrator', updatedAt: '2026-12-10T09:15:00Z' },
  { id: 'lambda', name: 'Lambda Pay', type: 'Fintech', status: 'More information needed', role: 'Administrator', updatedAt: '2026-12-12T11:30:00Z' },
  { id: 'mu', name: 'Mu Trading', type: 'Company', status: 'Draft', role: 'Administrator', updatedAt: '2026-12-11T15:02:00Z' },
  { id: 'nu', name: 'Nu Ventures', type: 'Company', status: 'Rejected', role: 'Administrator', updatedAt: '2026-11-28T12:00:00Z' },
  { id: 'delta', name: 'Delta Solutions', type: 'Company', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-30T12:00:00Z' },
  { id: 'eta', name: 'Eta Enterprises', type: 'LLP', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-24T12:00:00Z' },
  { id: 'iota', name: 'Iota Investments', type: 'Fund', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-12T12:00:00Z' },
]

const SEED_ENTITIES: StoredEntity[] = [
  ...ANDREW_ENTITIES.map((entity) => ({ ...entity, userId: ANDREW_ID })),
  {
    id: 'northlight',
    name: 'Northlight Studio',
    status: 'Draft',
    role: 'Administrator',
    updatedAt: '2026-12-14T10:30:00Z',
    userId: SAM_ID,
  },
]

/** The canvas's Recent activity, plus one older event that the newest 8 leave out. */
const SEED_ACTIVITY: StoredActivity[] = [
  { id: 'ev-1', entityId: 'acme', message: 'Payment PAY-10477 failed · Beneficiary account closed', at: '2026-12-14T09:41:00Z', tone: 'danger' },
  { id: 'ev-2', entityId: 'acme', message: 'Sara Okafor submitted PAY-10482 for approval', at: '2026-12-14T08:22:00Z', tone: 'warning' },
  { id: 'ev-3', entityId: 'acme', message: 'Trade TRD-5521 settled · 63,580.00 USD', at: '2026-12-14T08:05:00Z', tone: 'done' },
  { id: 'ev-4', entityId: 'beta', message: 'Gamma Services received 42,000.00 EUR', at: '2026-12-13T16:10:00Z', tone: 'done' },
  { id: 'ev-5', entityId: 'lambda', message: 'Compliance asked Lambda Pay for 2 more items', at: '2026-12-12T11:30:00Z', tone: 'warning' },
  { id: 'ev-6', entityId: 'mu', message: 'Mu Trading saved “Business profile”', at: '2026-12-11T15:02:00Z', tone: 'neutral' },
  { id: 'ev-7', entityId: 'kappa', message: 'Kappa Logistics went into compliance review', at: '2026-12-10T09:15:00Z', tone: 'info' },
  { id: 'ev-8', entityId: 'zeta', message: 'November statement ready for Zeta Holdings', at: '2026-12-01T06:00:00Z', tone: 'neutral' },
  { id: 'ev-9', entityId: 'delta', message: 'Delta Solutions was closed', at: '2026-10-30T12:00:00Z', tone: 'neutral' },
]

/** A fresh database. A deep copy, so writes never reach the seed arrays and a reset really starts over. */
function seed(): Db {
  return structuredClone({
    version: DB_VERSION,
    seededAt: new Date().toISOString(),
    sessionUserId: null,
    pendingSignInUserId: null,
    pendingSignUp: null,
    users: [
      { id: ANDREW_ID, name: 'Andrew Mensah', email: DEMO_EMAIL.andrew, phone: '+44 7700 900482', kind: 'client' },
      { id: 'u-nadia', name: 'Nadia Karim', email: DEMO_EMAIL.nadia, kind: 'compliance', title: 'Compliance lead' },
      { id: 'u-owen', name: 'Owen Price', email: 'owen@ledgerline.io', kind: 'compliance', title: 'Compliance analyst' },
      { id: SAM_ID, name: 'Sam Patel', email: DEMO_EMAIL.sam, phone: '+44 7700 900318', kind: 'client' },
    ],
    entities: SEED_ENTITIES,
    applications: [...SEED_APPLICATIONS, newApplication({
        id: 'northlight',
        reference: 'APP-2026-0466',
        entityName: 'Northlight Studio',
        userId: SAM_ID,
        startedAt: '2026-12-14T10:30:00Z',
      })],
    activity: SEED_ACTIVITY,
    health: { mode: 'healthy', partialService: 'fx', schedule: null },
    demo: { roles: {}, timeSpeed: 'normal', idChecks: 'pass' },
    idempotency: {},
  } satisfies Db)
}

function save(db: Db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

/** The stored database, or null if there is none or it can't be read. */
function readStored(): Db | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(DB_KEY) ?? 'null') as Db | null
    // An older shape is reseeded rather than patched: version 1 had no per-user entities, version 2 no applications, version 3 no save times, version 4 no section answers, version 5 no Company details, version 6 no Business profile, version 7 no people’s details.
    return parsed?.version === DB_VERSION ? parsed : null
  } catch {
    return null
  }
}

function load(): Db {
  const existing = readStored()
  // Spread over the seed so a database saved by an older slice gains any new fields, then saved so they stay put.
  const db = existing ? { ...seed(), ...existing } : seed()
  save(db)
  return db
}

let state = load()

/** Read the database. Change it only through `write`. */
export function read(): Readonly<Db> {
  return state
}

/** The only way to change the database, so every change is saved. */
export function write(change: (db: Db) => void) {
  change(state)
  save(state)
}

/** “Reset demo data”: back to the seed. */
export function reset() {
  state = seed()
  save(state)
}

/** Tests: read storage again, as a page refresh would. */
export function reloadFromStorage() {
  state = load()
}
