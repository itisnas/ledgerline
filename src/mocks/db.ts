import { DEMO_EMAIL, type DemoHealth, type DemoSettings, type Entity, type Me } from '@/api/types'

export const DB_KEY = 'ledgerline-db-v1'

type StoredResponse = { status: number; body: unknown }

export type Db = {
  version: 1
  seededAt: string
  sessionUserId: string | null
  /** Signed in with a password, waiting for the code. */
  pendingSignInUserId: string | null
  users: Me[]
  // ponytail: every client sees these, Andrew's entities; per-user membership arrives with sign-up (slice 1.4).
  entities: Entity[]
  health: DemoHealth
  demo: DemoSettings
  /** Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: Record<string, StoredResponse>
}

/** The spec's seed table, in the global dashboard's order: live, then applications, then inactive. */
const SEED_ENTITIES: Entity[] = [
  { id: 'acme', name: 'Acme Corp', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-14T09:42:00Z' },
  { id: 'beta', name: 'Beta Industries', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z' },
  { id: 'gamma', name: 'Gamma Services', type: 'Sub-account', status: 'Active', role: 'Administrator', updatedAt: '2026-12-13T16:10:00Z', parentId: 'beta' },
  { id: 'epsilon', name: 'Epsilon Systems', type: 'Fintech', status: 'Active', role: 'Viewer', updatedAt: '2026-12-12T10:05:00Z' },
  { id: 'zeta', name: 'Zeta Holdings', type: 'Fund', status: 'Active', role: 'Viewer', updatedAt: '2026-12-09T14:20:00Z' },
  { id: 'theta', name: 'Theta Group', type: 'Company', status: 'Active', role: 'Administrator', updatedAt: '2026-11-02T11:00:00Z' },
  { id: 'kappa', name: 'Kappa Logistics', type: 'Company', status: 'In review', role: 'Administrator', updatedAt: '2026-12-10T09:15:00Z', sectionsComplete: 7 },
  { id: 'lambda', name: 'Lambda Pay', type: 'Fintech', status: 'More information needed', role: 'Administrator', updatedAt: '2026-12-12T11:30:00Z', sectionsComplete: 5 },
  { id: 'mu', name: 'Mu Trading', type: 'Company', status: 'Draft', role: 'Administrator', updatedAt: '2026-12-11T15:02:00Z', sectionsComplete: 3 },
  { id: 'nu', name: 'Nu Ventures', type: 'Company', status: 'Rejected', role: 'Administrator', updatedAt: '2026-11-28T12:00:00Z' },
  { id: 'delta', name: 'Delta Solutions', type: 'Company', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-30T12:00:00Z' },
  { id: 'eta', name: 'Eta Enterprises', type: 'LLP', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-24T12:00:00Z' },
  { id: 'iota', name: 'Iota Investments', type: 'Fund', status: 'Inactive', role: 'Approver', updatedAt: '2026-10-12T12:00:00Z' },
]

function seed(): Db {
  return {
    version: 1,
    seededAt: new Date().toISOString(),
    sessionUserId: null,
    pendingSignInUserId: null,
    users: [
      { id: 'u-andrew', name: 'Andrew Mensah', email: DEMO_EMAIL.andrew, phone: '+44 7700 900482', kind: 'client' },
      { id: 'u-nadia', name: 'Nadia Karim', email: DEMO_EMAIL.nadia, kind: 'compliance', title: 'Compliance lead' },
      { id: 'u-owen', name: 'Owen Price', email: 'owen@ledgerline.io', kind: 'compliance', title: 'Compliance analyst' },
      { id: 'u-sam', name: 'Sam Patel', email: 'sam@northlightstudio.co.uk', kind: 'client' },
    ],
    entities: SEED_ENTITIES,
    health: { mode: 'healthy', partialService: 'fx', schedule: null },
    demo: { roles: {}, timeSpeed: 'normal' },
    idempotency: {},
  }
}

function save(db: Db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

/** The stored database, or null if there is none or it can't be read. */
function readStored(): Db | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(DB_KEY) ?? 'null') as Db | null
    return parsed?.version === 1 ? parsed : null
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
