import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { Application, DEMO_EMAIL, endpoints } from '@/contract'
import { DB_KEY, DB_VERSION, read, reset, write, type StoredReview } from './db'
import { refreshPage, startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ACME } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  // These tests use /me as an ordinary endpoint, so Andrew is signed in.
  await signInAs(DEMO_EMAIL.andrew)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('mock database', () => {
  const stored = () => JSON.parse(localStorage.getItem(DB_KEY) ?? 'null')

  it('persists every write to ledgerline-db-v1', () => {
    // Act
    write((db) => {
      db.users[0].name = 'Andrew M.'
    })

    // Assert
    expect(stored().users[0].name).toBe('Andrew M.')
  })

  it('a write survives a refresh', async () => {
    // Arrange
    write((db) => {
      db.users[0].name = 'Andrew M.'
    })

    // Act
    await refreshPage(server)

    // Assert
    expect(await apiClient.get(endpoints.me)).toMatchObject({ name: 'Andrew M.' })
  })

  it('a database saved without some fields gains them, saved, so they stay the same on the next load', async () => {
    // Arrange: a database saved before some fields existed.
    localStorage.setItem(DB_KEY, JSON.stringify({ version: DB_VERSION, sessionUserId: 'u-andrew' }))
    await refreshPage(server)
    const { seededAt } = stored()

    // Act
    await refreshPage(server)

    // Assert
    expect(stored().seededAt).toBe(seededAt)
    expect(stored().users).toHaveLength(4)
    expect(await apiClient.get(endpoints.me)).toMatchObject({ id: 'u-andrew' })
  })

  it('takes in what another tab saves, and keeps its own user', async () => {
    // Arrange: two tabs, each with its own copy of the database.
    const { read, write } = await import('./db')
    write((db) => (db.sessionUserId = 'andrew'))
    vi.resetModules()
    const otherTab = await import('./db')

    // Act: the browser tells every tab but the one that saved.
    otherTab.write((db) => {
      db.sessionUserId = 'nadia'
      db.entities[0].name = 'Renamed there'
    })
    window.dispatchEvent(new StorageEvent('storage', { key: DB_KEY }))

    // Assert
    expect(read().entities[0].name).toBe('Renamed there')
    expect(read().sessionUserId).toBe('andrew')
  })

  it('a reset forgets what was added since, so the seed itself never changes', () => {
    // Arrange: an entity and an activity event added after seeding.
    reset()
    write((db) => {
      db.entities.push({ ...db.entities[0], id: 'added' })
      db.activity.push({ ...db.activity[0], id: 'added' })
    })

    // Act
    reset()

    // Assert
    expect(read().entities.map((entity) => entity.id)).not.toContain('added')
    expect(read().activity.map((event) => event.id)).not.toContain('added')
  })

  it('reseeds when storage is corrupt', async () => {
    // Arrange
    localStorage.setItem(DB_KEY, '{nope')

    // Act
    await refreshPage(server)

    // Assert
    expect(stored().users).toHaveLength(4)
  })

  it('reseeds when what is stored breaks the contract, and logs what was wrong', async () => {
    // Arrange: this version's database, holding a user with no name.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [{ name: _missing, ...nameless }, ...others] = stored().users
    localStorage.setItem(DB_KEY, JSON.stringify({ ...stored(), users: [nameless, ...others] }))

    // Act
    await refreshPage(server)

    // Assert
    expect(stored().users[0].name).toBe('Andrew Mensah')
    expect(stored().sessionUserId).toBeNull()
    expect(logged).toHaveBeenCalledWith(expect.stringMatching(/seeded again[\s\S]*users\[0\]\.name/))
  })

  it('a refresh keeps what is stored, a case’s earlier copy as the contract has it', async () => {
    // Arrange: beside the seed, what only appears as the demo is used.
    const pendingCheck = { endsAt: Date.now() + 60_000, outcome: 'verified' as const }
    write((db) => {
      db.pendingSignUp = { name: 'Sam Patel', email: DEMO_EMAIL.sam, phone: '7700 900123' }
      db.applications[0].people[0].pendingCheck = pendingCheck
      db.applications[0].identity.pendingCheck = pendingCheck
      db.idempotency.sent = { bodyHash: 'ab12', status: 201, body: { id: 'added' } }
      db.demo.roles = { [ACME]: 'viewer' }
      db.health.schedule = { downAt: 1, upAt: 2 }
    })
    const before = stored()

    // Act
    await refreshPage(server)

    // Assert: the earlier copy goes without the store's own additions, such as whose it is; nothing reads them.
    const reviews = before.reviews.map((review: StoredReview) =>
      review.previous ? { ...review, previous: Application.parse(review.previous) } : review,
    )
    expect(stored()).toEqual({ ...before, reviews })
  })
})
