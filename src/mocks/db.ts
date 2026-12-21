import { DEMO_EMAIL, type DemoHealth, type DemoSettings, type Me } from '@/api/types'

export const DB_KEY = 'ledgerline-db-v1'

type StoredResponse = { status: number; body: unknown }

export type Db = {
  version: 1
  seededAt: string
  sessionUserId: string | null
  /** Signed in with a password, waiting for the code. */
  pendingSignInUserId: string | null
  users: Me[]
  health: DemoHealth
  demo: DemoSettings
  /** Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: Record<string, StoredResponse>
}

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
