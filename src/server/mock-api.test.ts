import { http, HttpResponse } from 'msw'
import { z } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import {
  Application,
  DEMO_EMAIL,
  endpoints,
  SERVICES,
  type DemoHealthUpdate,
  type DemoSettingsUpdate,
  type Endpoint,
} from '@/contract'
import { DB_KEY, DB_VERSION, read, reset, write, type StoredReview } from './store/db'
import { api, idempotent } from './http'
import { refreshPage, startMockServer } from '@/test/mock-server'
import { sendRaw, statusOf } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { ACME } from '@/server/seeds/entity-ids'

// Test-only endpoints to exercise the shared plumbing.
const echo: Endpoint<{ n: number; key: string | null }, object> = {
  method: 'POST',
  path: '/__test/echo',
  summary: 'Counts writes and echoes the Idempotency-Key.',
  body: z.object({}),
  response: z.object({ n: z.number(), key: z.string().nullable() }),
}

const failsWithProblem: Endpoint<unknown> = {
  method: 'GET',
  path: '/__test/problem',
  summary: 'Always a 422.',
  response: z.unknown(),
}

let writes = 0
const server = startMockServer(
  http.post(
    api('/__test/echo'),
    idempotent(async ({ request }) => {
      writes++
      return HttpResponse.json({ n: writes, key: request.headers.get('Idempotency-Key') }, { status: 201 })
    }),
  ),
  http.get(api('/__test/problem'), () =>
    HttpResponse.json(
      { title: 'Check the amount', status: 422, errors: { amount: 'Enter an amount' } },
      { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
    ),
  ),
)

beforeEach(async () => {
  // These tests use /me as an ordinary endpoint, so Andrew is signed in.
  await signInAs(DEMO_EMAIL.andrew)
  writes = 0
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('mock API', () => {
  it('GET /me returns the signed-in user', async () => {
    // Act
    const me = await apiClient.get(endpoints.me)

    // Assert
    expect(me).toMatchObject({ name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk', kind: 'client' })
  })

  it('GET /me is 401 when signed out', async () => {
    // Arrange
    write((db) => {
      db.sessionUserId = null
    })

    // Act
    const err = await apiClient.get(endpoints.me).catch((e: unknown) => e)

    // Assert
    expect(err).toMatchObject({ status: 401 })
  })

  it('GET /health reports every service', async () => {
    // Act
    const health = await apiClient.get(endpoints.health)

    // Assert
    expect(health).toMatchObject({
      status: 'ok',
      services: { payments: 'ok', fx: 'ok', onboarding: 'ok' },
    })
  })

  it('every POST carries an Idempotency-Key', async () => {
    // Act
    const { key } = await apiClient.send(echo, {})

    // Assert
    expect(key).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('a POST with a key already seen answers as before, without writing twice', async () => {
    // Arrange
    const first = await apiClient.send(echo, {}, { idempotencyKey: 'seen' })

    // Act
    const repeated = await apiClient.send(echo, {}, { idempotencyKey: 'seen' })

    // Assert
    expect(repeated).toEqual(first)
    expect(writes).toBe(1)
  })

  it('a second POST without a key of its own is a new write', async () => {
    // Arrange
    await apiClient.send(echo, {})

    // Act
    const second = await apiClient.send(echo, {})

    // Assert
    expect(second.n).toBe(2)
  })

  it('rejects a POST without an Idempotency-Key', async () => {
    // Act
    const res = await fetch(new URL(api('/__test/echo'), location.origin), { method: 'POST' })

    // Assert
    expect(res.status).toBe(400)
    expect(writes).toBe(0)
  })

  it('turns problem+json into an ApiError with field errors', async () => {
    // Act
    const err = await apiClient.get(failsWithProblem).catch((e: unknown) => e)

    // Assert
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ problem: { errors: { amount: 'Enter an amount' } } })
  })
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
    const pendingCheck = { endsAt: Date.now() + 60_000, outcome: 'Verified' as const }
    write((db) => {
      db.pendingSignUp = { name: 'Sam Patel', email: DEMO_EMAIL.sam, phone: '7700 900123' }
      db.applications[0].people[0].pendingCheck = pendingCheck
      db.applications[0].identity.pendingCheck = pendingCheck
      db.idempotency.sent = { status: 201, body: { id: 'added' } }
      db.demo.roles = { [ACME]: 'Viewer' }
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

describe('health modes', () => {
  const setHealth = (update: DemoHealthUpdate) => apiClient.send(endpoints.updateDemoHealth, update)

  it('Down: every /api request is 503 with Retry-After 30', async () => {
    // Arrange
    await setHealth({ mode: 'down' })

    // Act
    const err = await apiClient.get(endpoints.me).catch((e: unknown) => e)

    // Assert
    expect(err).toMatchObject({ status: 503, retryAfter: 30 })
  })

  it('Down: /health and /__demo still answer', async () => {
    // Arrange
    await setHealth({ mode: 'down' })

    // Act
    const health = await apiClient.get(endpoints.health)
    const demoHealth = await apiClient.get(endpoints.demoHealth)

    // Assert
    expect(health).toMatchObject({ status: 'down' })
    expect(demoHealth).toMatchObject({ mode: 'down' })
  })

  it('Partial outage fails only the chosen service', async () => {
    // Arrange
    await setHealth({ mode: 'partial', partialService: 'payments' })

    // Act
    const statuses = [await statusOf(`/entities/${ACME}/payments`), await statusOf('/me')]
    const health = await apiClient.get(endpoints.health)

    // Assert
    expect(statuses).toEqual([503, 200])
    expect(health).toMatchObject({
      status: 'degraded',
      services: { payments: 'down', fx: 'ok' },
    })
  })

  it('an onboarding outage fails the applications, not the entity list every entity page reads', async () => {
    // Arrange
    await setHealth({ mode: 'partial', partialService: 'onboarding' })

    // Act
    const statuses = [await statusOf('/applications'), await statusOf('/entities')]

    // Assert
    expect(statuses).toEqual([503, 200])
  })

  // The roll is what each request draws from 0 to 1: Degraded fails the lowest 10%, Flaky the lowest 30%.
  it.each([
    ['degraded', 0.02, 500],
    ['degraded', 0.07, 502],
    ['degraded', 0.5, 200],
    ['flaky', 0.2, 503],
  ] as const)('%s: a request that rolls %s answers %s', async (mode, roll, answer) => {
    // Arrange
    await setHealth({ mode })
    vi.spyOn(Math, 'random').mockReturnValue(roll)

    // Act
    const status = await statusOf('/me')

    // Assert
    expect(status).toBe(answer)
  })

  it('Flaky reports itself degraded', async () => {
    // Arrange
    await setHealth({ mode: 'flaky' })

    // Act
    const health = await apiClient.get(endpoints.health)

    // Assert
    expect(health).toMatchObject({ status: 'degraded' })
  })

  it('a scheduled outage goes down after 60s and comes back after 2 more minutes', async () => {
    // Arrange
    const t0 = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(t0)
    await setHealth({ scheduleOutage: true })

    // Act
    const before = await statusOf('/me')
    clock.mockReturnValue(t0 + 61_000)
    const during = await statusOf('/me')
    clock.mockReturnValue(t0 + 181_000)
    const after = await statusOf('/me')

    // Assert
    expect([before, during, after]).toEqual([200, 503, 200])
    expect(read().health.schedule).toBeNull()
  })

  it('picking a mode by hand cancels a scheduled outage, even one set in the same update', async () => {
    // Arrange
    await setHealth({ scheduleOutage: true })

    // Act
    await setHealth({ scheduleOutage: true, mode: 'degraded' })

    // Assert
    expect(read().health).toMatchObject({ mode: 'degraded', schedule: null })
  })

  it.each([
    ['/fx/quotes', 'fx'],
    ['/payments/PAY-1/approve', 'payments'],
    [`/entities/${ACME}/approvals`, 'payments'],
    ['/applications/app-1/submit', 'onboarding'],
  ] as const)('%s fails while %s is out', async (path, partialService) => {
    // Arrange
    await setHealth({ mode: 'partial', partialService })

    // Act
    const status = await statusOf(path)

    // Assert
    expect(status).toBe(503)
  })

  it.each(SERVICES)('the entity list and its accounts answer while %s is out', async (partialService) => {
    // Arrange
    await setHealth({ mode: 'partial', partialService })

    // Act
    const statuses = [await statusOf('/entities'), await statusOf(`/entities/${ACME}/accounts`)]

    // Assert
    expect(statuses).toEqual([200, 200])
  })

  it('persists the mode', async () => {
    // Arrange
    await setHealth({ mode: 'down' })

    // Act
    await refreshPage(server)

    // Assert
    expect(await apiClient.get(endpoints.demoHealth)).toMatchObject({ mode: 'down' })
  })
})

describe('demo settings', () => {
  const viewerAtAcme: DemoSettingsUpdate = { role: { entityId: ACME, role: 'Viewer' } }

  it('answers with the role now held in the entity', async () => {
    // Act
    const settings = await apiClient.send(endpoints.updateDemoSettings, viewerAtAcme)

    // Assert
    expect(settings.roles[ACME]).toBe('Viewer')
  })

  it('the role survives a refresh', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, viewerAtAcme)

    // Act
    await refreshPage(server)

    // Assert
    const settings = await apiClient.get(endpoints.demoSettings)
    expect(settings.roles[ACME]).toBe('Viewer')
  })

  it('Fast time speed runs backend timers 5× faster: a scheduled outage starts after 12s and lasts 24s', async () => {
    // Arrange
    const t0 = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(t0)
    await apiClient.send(endpoints.updateDemoSettings, { timeSpeed: 'fast' })
    await apiClient.send(endpoints.updateDemoHealth, { scheduleOutage: true })

    // Act
    clock.mockReturnValue(t0 + 13_000)
    const during = await statusOf('/me')
    clock.mockReturnValue(t0 + 37_000)
    const after = await statusOf('/me')

    // Assert
    expect(during).toBe(503)
    expect(after).toBe(200)
  })

  it.each([
    ['role', { role: { entityId: ACME, role: 'Owner' } }],
    ['time speed', { timeSpeed: 'warp' }],
  ])('rejects a %s it doesn’t know', async (_setting, update) => {
    // Act
    const answer = await sendRaw('PUT', '/__demo/settings', update)

    // Assert
    expect(answer.status).toBe(400)
    expect(read().demo).toEqual({ roles: {}, timeSpeed: 'normal', idChecks: 'pass' })
  })

  it('Reset demo data reseeds the database and sets health to Healthy', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, {
      role: { entityId: ACME, role: 'Viewer' },
      timeSpeed: 'fast',
    })
    await apiClient.send(endpoints.updateDemoHealth, { mode: 'down' })

    // Act
    await apiClient.send(endpoints.resetDemo, undefined)

    // Assert
    expect(read().health.mode).toBe('healthy')
    expect(read().demo).toEqual({ roles: {}, timeSpeed: 'normal', idChecks: 'pass' })
  })

  it('Reset demo data keeps the presenter signed in', async () => {
    // Act
    await apiClient.send(endpoints.resetDemo, undefined)

    // Assert
    expect((await apiClient.get(endpoints.me)).id).toBe('u-andrew')
  })
})
