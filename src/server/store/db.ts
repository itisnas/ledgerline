import type {
  Account,
  ActivityTone,
  Application,
  AuditEntry,
  DemoHealth,
  DemoSettings,
  Entity,
  Me,
  Payment,
  Trade,
  Transaction,
  VirtualIbanRequest,
} from '@/contract'
import type { ReviewRecord } from '@/domain/compliance/queue'
import type { SignUpDetails } from '@/domain/account/accounts'
import type { TrackedPerson } from '@/domain/onboarding/id-checks'
import type { TrackedIdentity } from '@/domain/onboarding/identity'
import { SEED_ACTIVITY, SEED_ENTITIES, SEED_USERS } from '../seeds/accounts'
import { SEED_APPLICATIONS } from '../seeds/applications'
import { SEED_AUDIT } from '../seeds/audit'
import {
  SEED_ACCOUNTS,
  SEED_PAYMENTS,
  SEED_TRADES,
  SEED_TRANSACTIONS,
  SEED_VIRTUAL_IBAN_REQUESTS,
} from '../seeds/banking'
import { SEED_REVIEWS } from '../seeds/reviews'
import { anchoredToToday } from '../seeds/today'

export const DB_KEY = 'ledgerline-db-v1'

/** The shape's version, stored inside it; the key keeps its name so old databases are found and replaced. */
export const DB_VERSION = 30

export type StoredResponse = { status: number; body: unknown }

/** An activity event as stored: by entity id, so a renamed entity shows its new name. */
export type StoredActivity = { id: string; entityId: string; message: string; at: string; tone: ActivityTone }

/** An application as stored: with the one user who sees it, and each person's ID check end while it is under way. */
export type StoredApplication = Application & { userId: string; people: TrackedPerson[]; identity: TrackedIdentity }

/**
 * Compliance's own record of a submitted application, apart from the application itself, which its client
 * receives: the risk rating, and what the client changed when they last resubmitted.
 */
export type StoredReview = ReviewRecord & { applicationId: string }

/** An entity as stored: with the one user who sees it. */
export type StoredEntity = Entity & { userId: string }

export type Db = {
  version: typeof DB_VERSION
  seededAt: string
  sessionUserId: string | null
  /** Signed in with a password, waiting for the code. */
  pendingSignInUserId: string | null
  /** Signed up, waiting for the email code. Nothing is created until the code is entered. */
  pendingSignUp: SignUpDetails | null
  users: Me[]
  entities: StoredEntity[]
  applications: StoredApplication[]
  reviews: StoredReview[]
  /** Append-only: every action on every case. */
  audit: AuditEntry[]
  activity: StoredActivity[]
  accounts: Account[]
  virtualIbanRequests: VirtualIbanRequest[]
  transactions: Transaction[]
  payments: Payment[]
  trades: Trade[]
  health: DemoHealth
  demo: DemoSettings
  /** Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: Record<string, StoredResponse>
}

/**
 * A fresh database, its dates moved to today. A deep copy, so writes never reach the seed arrays and a reset really
 * starts over.
 */
function seed(): Db {
  return anchoredToToday(
    structuredClone({
      version: DB_VERSION,
      seededAt: new Date().toISOString(),
      sessionUserId: null,
      pendingSignInUserId: null,
      pendingSignUp: null,
      users: SEED_USERS,
      entities: SEED_ENTITIES,
      applications: SEED_APPLICATIONS,
      reviews: SEED_REVIEWS,
      audit: SEED_AUDIT,
      activity: SEED_ACTIVITY,
      accounts: SEED_ACCOUNTS,
      virtualIbanRequests: SEED_VIRTUAL_IBAN_REQUESTS,
      transactions: SEED_TRANSACTIONS,
      payments: SEED_PAYMENTS,
      trades: SEED_TRADES,
      health: { mode: 'healthy', partialService: 'fx', schedule: null },
      demo: { roles: {}, timeSpeed: 'normal', idChecks: 'pass' },
      idempotency: {},
    } satisfies Db),
  )
}

function save(db: Db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

/** The stored database, or null if there is none or it can't be read. */
function readStored(): Db | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(DB_KEY) ?? 'null') as Db | null

    // An older shape is reseeded rather than patched: version 1 had no per-user entities, version 2 no applications,
    // version 3 no save times, version 4 no section answers, version 5 no Company details, version 6 no Business
    // profile, version 7 no people’s details, version 8 no identity check, version 9 no documents, version 10 no
    // declarations, version 11 the older Lambda Pay and Nu Ventures seeds, version 12 no compliance reviews and fixed
    // seed dates, version 14 a stored risk rating in place of screening and the automatic one, version 16 live
    // applications with no time they went live, version 17 seeded cases with no history in the audit log, version 18
    // an account balance in one currency and no payments or trades, version 19 no accounts, payments or trades for
    // the entities other than Acme, version 20 names as entity ids, version 21 no virtual IBAN requests, version 22
    // no ledger, version 23 account numbers as account ids, version 24 SGD in Vendors where the canvas has SEK,
    // version 28 Acme’s older currencies and trades, and no ledger for the other entities, version 29 first
    // names as person ids.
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
