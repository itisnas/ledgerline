import type { DemoHealth, Me } from '@/api/types'

export const DB_KEY = 'ledgerline-db-v1'

type StoredResponse = { status: number; body: unknown }

export type Db = {
  version: 1
  seededAt: string
  sessionUserId: string | null
  users: Me[]
  health: DemoHealth
  /** Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: Record<string, StoredResponse>
}

export function seed(): Db {
  return {
    version: 1,
    seededAt: new Date().toISOString(),
    // ponytail: signed in as Andrew until sign-in (slice 1.1) sets the session.
    sessionUserId: 'u-andrew',
    users: [
      { id: 'u-andrew', name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk', phone: '+44 7700 900482', kind: 'client' },
      { id: 'u-nadia', name: 'Nadia Karim', email: 'nadia@ledgerline.io', kind: 'compliance', title: 'Compliance lead' },
      { id: 'u-owen', name: 'Owen Price', email: 'owen@ledgerline.io', kind: 'compliance', title: 'Compliance analyst' },
      { id: 'u-sam', name: 'Sam Patel', email: 'sam@northlightstudio.co.uk', kind: 'client' },
    ],
    health: { mode: 'healthy', partialService: 'fx', schedule: null },
    idempotency: {},
  }
}

function load(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Db
      if (parsed.version === 1) return { ...seed(), ...parsed, health: parsed.health ?? seed().health }
    }
  } catch {
    // Corrupt or unavailable storage: start from the seed.
  }
  const fresh = seed()
  localStorage.setItem(DB_KEY, JSON.stringify(fresh))
  return fresh
}

let state = load()

/** Read the database. Treat the result as read-only; change it through `write`. */
export function read(): Readonly<Db> {
  return state
}

/** Change the database and save it to localStorage. */
export function write<T>(change: (db: Db) => T): T {
  const result = change(state)
  localStorage.setItem(DB_KEY, JSON.stringify(state))
  return result
}

/** “Reset demo data”: back to the seed. */
export function reset() {
  state = seed()
  localStorage.setItem(DB_KEY, JSON.stringify(state))
}

/** Tests: re-read localStorage as a page refresh would. */
export function reloadFromStorage() {
  state = load()
}
