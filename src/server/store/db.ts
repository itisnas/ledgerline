import { z } from 'zod'
import {
  Account,
  ActivityTone,
  Application,
  AuditEntry,
  DemoHealth,
  DemoSettings,
  Entity,
  IsoDateTime,
  Me,
  SubAccountRequest,
  Trade,
  Transaction,
  VirtualIbanRequest,
} from '@/contract'
import { Approver } from '@/domain/banking/approvals'
import { SavedPayee } from '@/domain/banking/payees'
import { TrackedPayment } from '@/domain/banking/payments'
import { ReviewRecord } from '@/domain/compliance/review-record'
import { SignUpDetails } from '@/domain/account/accounts'
import { TrackedPerson } from '@/domain/onboarding/id-checks'
import { TrackedIdentity } from '@/domain/onboarding/identity'
import { SEED_ACTIVITY, SEED_ENTITIES, SEED_USERS } from '../seeds/accounts'
import { SEED_APPLICATIONS } from '../seeds/applications'
import { SEED_AUDIT } from '../seeds/audit'
import {
  SEED_ACCOUNTS,
  SEED_SUB_ACCOUNT_REQUESTS,
  SEED_TRADES,
  SEED_TRANSACTIONS,
  SEED_VIRTUAL_IBAN_REQUESTS,
} from '../seeds/banking'
import { SEED_PAYEES } from '../seeds/payees'
import { SEED_PAYMENTS } from '../seeds/payments'
import { SEED_REVIEWS } from '../seeds/reviews'
import { anchoredToToday } from '../seeds/today'

export const DB_KEY = 'ledgerline-db-v1'

/**
 * The shape's version, stored inside it; the key keeps its name so old databases are found and replaced.
 * What each older version lacked: docs/decisions.md, "Database versions". Add a line there when this goes up.
 */
export const DB_VERSION = 47

/** The first answer to a POST, and a hash of the body it answered, to tell a repeat from a different request. */
const StoredResponse = z.object({ bodyHash: z.string(), status: z.number(), body: z.unknown() })
export type StoredResponse = z.infer<typeof StoredResponse>

/** An activity event as stored: by entity id, so a renamed entity shows its new name. */
const StoredActivity = z.object({
  id: z.string(),
  entityId: z.string(),
  message: z.string(),
  at: IsoDateTime,
  tone: ActivityTone,
})
export type StoredActivity = z.infer<typeof StoredActivity>

/** An application as stored: with the one user who sees it, and each person's ID check end while it is under way. */
const StoredApplication = Application.extend({
  userId: z.string(),
  people: z.array(TrackedPerson),
  identity: TrackedIdentity,
})
export type StoredApplication = z.infer<typeof StoredApplication>

/**
 * Compliance's own record of a submitted application, apart from the application itself, which its client
 * receives: the risk rating, and what the client changed when they last resubmitted.
 */
const StoredReview = ReviewRecord.extend({ applicationId: z.string() })
export type StoredReview = z.infer<typeof StoredReview>

/** An entity as stored: with the one user who sees it, and who else in it can approve payments. */
const StoredEntity = Entity.extend({ userId: z.string(), colleagues: z.array(Approver).optional() })
export type StoredEntity = z.infer<typeof StoredEntity>

const Db = z.object({
  version: z.literal(DB_VERSION),
  seededAt: IsoDateTime,
  sessionUserId: z.string().nullable(),
  /** Signed in with a password, waiting for the code. */
  pendingSignInUserId: z.string().nullable(),
  /** Signed up, waiting for the email code. Nothing is created until the code is entered. */
  pendingSignUp: SignUpDetails.nullable(),
  users: z.array(Me),
  entities: z.array(StoredEntity),
  applications: z.array(StoredApplication),
  reviews: z.array(StoredReview),
  /** Append-only: every action on every case. */
  audit: z.array(AuditEntry),
  activity: z.array(StoredActivity),
  accounts: z.array(Account),
  virtualIbanRequests: z.array(VirtualIbanRequest),
  subAccountRequests: z.array(SubAccountRequest),
  transactions: z.array(Transaction),
  payments: z.array(TrackedPayment),
  payees: z.array(SavedPayee),
  trades: z.array(Trade),
  health: DemoHealth,
  demo: DemoSettings,
  /** User, method, path and Idempotency-Key → the first response, so a repeated POST never runs twice. */
  idempotency: z.record(z.string(), StoredResponse),
})
export type Db = z.infer<typeof Db>

/**
 * How many accounts have opened since the seed. New ones are numbered on from it, so the first gets the canvas's number.
 */
export const openedSinceSeed = (db: Db) => db.accounts.length - SEED_ACCOUNTS.length

/** Any database of this version, whatever else it holds. */
const CurrentVersion = z.looseObject({ version: z.literal(DB_VERSION) })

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
      subAccountRequests: SEED_SUB_ACCOUNT_REQUESTS,
      transactions: SEED_TRANSACTIONS,
      payments: SEED_PAYMENTS,
      payees: SEED_PAYEES,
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

/** What the browser has stored, or null if there is nothing or it isn't JSON. */
function readStorage(): unknown {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY) ?? 'null')
  } catch {
    return null
  }
}

/** The stored database, or null if there is none, its shape is an older one, or it breaks the schema. */
function readStored(): Db | null {
  const stored = CurrentVersion.safeParse(readStorage())
  if (!stored.success) return null

  // Spread over the seed so a database saved by an older slice gains any new fields.
  const db = Db.safeParse({ ...seed(), ...stored.data })
  if (db.success) return db.data

  console.error(`The stored demo database is not valid, so it was seeded again.\n${z.prettifyError(db.error)}`)

  return null
}

function load(): Db {
  // Saved at once, so what the seed fills in stays the same on the next load.
  const db = readStored() ?? seed()
  save(db)

  return db
}

let state = load()

/**
 * What another tab saves is every tab's database, as with a real backend; otherwise this tab's next write would undo it.
 * Who is signed in here stays, so a client's tab and a reviewer's can be open side by side.
 */
function takeInOtherTabs({ key }: StorageEvent) {
  const stored = key === DB_KEY && readStored()
  if (!stored) return

  const { sessionUserId, pendingSignInUserId, pendingSignUp } = state
  state = { ...stored, sessionUserId, pendingSignInUserId, pendingSignUp }
}

// The browser tells every tab but the one that saved.
window.addEventListener('storage', takeInOtherTabs)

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
