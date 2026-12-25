import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { z } from 'zod'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { retryDelay, shouldRetry } from '@/web/api/query-client'
import { DEMO_EMAIL, endpoints, type DemoHealthUpdate, type DemoSettingsUpdate, type Endpoint } from '@/contract'
import { DB_KEY, DB_VERSION, read, reloadFromStorage, reset, write } from './store/db'
import { handlers } from './handlers'
import { serviceOf } from './health'
import { api, idempotent } from './http'
import { setRandom } from './random'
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
const server = setupServer(
  ...handlers,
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

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(async () => {
  localStorage.clear()
  reset()
  // These tests use /me as an ordinary endpoint, so Andrew is signed in.
  await signInAs(DEMO_EMAIL.andrew)
  writes = 0
  setRandom(Math.random)
})

afterEach(() => {
  server.resetHandlers()
  vi.restoreAllMocks()
})

describe('mock API', () => {
  it('GET /me returns the signed-in user', async () => {
    const me = await apiClient.get(endpoints.me)
    expect(me).toMatchObject({ name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk', kind: 'client' })
  })

  it('GET /me is 401 when signed out', async () => {
    write((db) => {
      db.sessionUserId = null
    })

    await expect(apiClient.get(endpoints.me)).rejects.toMatchObject({ status: 401 })
  })

  it('GET /health reports every service', async () => {
    expect(await apiClient.get(endpoints.health)).toMatchObject({
      status: 'ok',
      services: { payments: 'ok', fx: 'ok', onboarding: 'ok' },
    })
  })

  it('every POST carries an Idempotency-Key, and a repeated key replays without writing twice', async () => {
    const a = await apiClient.send(echo, {})
    expect(a.key).toMatch(/^[0-9a-f-]{36}$/)
    const b = await apiClient.send(echo, {}, { idempotencyKey: a.key ?? undefined })
    expect(b).toEqual(a)
    expect(writes).toBe(1)
    const c = await apiClient.send(echo, {})
    expect(c.n).toBe(2)
  })

  it('rejects a POST without an Idempotency-Key', async () => {
    const res = await fetch(new URL(api('/__test/echo'), location.origin), { method: 'POST' })
    expect(res.status).toBe(400)
    expect(writes).toBe(0)
  })

  it('turns problem+json into an ApiError with field errors', async () => {
    const err = await apiClient.get(failsWithProblem).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).problem?.errors).toEqual({ amount: 'Enter an amount' })
  })
})

describe('mock database', () => {
  it('persists every write to ledgerline-db-v1 and survives a refresh', () => {
    const seededAt = read().seededAt
    write((db) => {
      db.users[0].name = 'Andrew M.'
    })

    expect(JSON.parse(localStorage.getItem(DB_KEY)!).users[0].name).toBe('Andrew M.')
    reloadFromStorage()
    expect(read().users[0].name).toBe('Andrew M.')
    expect(read().seededAt).toBe(seededAt)
  })

  it('a database saved without some fields gains them, saved, so they stay the same on the next load', () => {
    // Arrange: a database saved before some fields existed.
    localStorage.setItem(DB_KEY, JSON.stringify({ version: DB_VERSION, sessionUserId: 'u-andrew' }))
    reloadFromStorage()
    const seededAt = read().seededAt

    // Act
    reloadFromStorage()

    // Assert
    expect(read().seededAt).toBe(seededAt)
    expect(JSON.parse(localStorage.getItem(DB_KEY)!).users).toHaveLength(4)
    expect(read().sessionUserId).toBe('u-andrew')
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

  it('reseeds when storage is corrupt', () => {
    localStorage.setItem(DB_KEY, '{nope')
    reloadFromStorage()
    expect(read().users).toHaveLength(4)
  })
})

describe('query defaults', () => {
  it('retries GETs 3 times on 5xx and network errors, never on 4xx', () => {
    expect(shouldRetry(0, new ApiError(503))).toBe(true)
    expect(shouldRetry(2, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetry(3, new ApiError(503))).toBe(false)
    expect(shouldRetry(0, new ApiError(404))).toBe(false)
    expect(shouldRetry(0, new ApiError(429))).toBe(false)
  })

  it('backs off 1s, 2s, 4s, capped at 10s', () => {
    expect([0, 1, 2, 3, 4].map(retryDelay)).toEqual([1000, 2000, 4000, 8000, 10_000])
  })
})

describe('health modes', () => {
  const setHealth = (update: DemoHealthUpdate) => apiClient.send(endpoints.updateDemoHealth, update)

  it('Down: every /api request is 503 with Retry-After 30; /health and /__demo still answer', async () => {
    await setHealth({ mode: 'down' })
    const err = (await apiClient.get(endpoints.me).catch((e: unknown) => e)) as ApiError
    expect(err.status).toBe(503)
    expect(err.retryAfter).toBe(30)
    expect(await apiClient.get(endpoints.health)).toMatchObject({ status: 'down' })
    expect(await apiClient.get(endpoints.demoHealth)).toMatchObject({ mode: 'down' })
  })

  it('Partial outage fails only the chosen service', async () => {
    await setHealth({ mode: 'partial', partialService: 'payments' })
    expect(await statusOf(`/entities/${ACME}/payments`)).toBe(503)
    expect(await statusOf('/me')).toBe(200)
    expect(await apiClient.get(endpoints.health)).toMatchObject({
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

  it('Degraded injects 500/502 for 10% of requests; Flaky 503 for 30%', async () => {
    await setHealth({ mode: 'degraded' })
    setRandom(() => 0.02)
    expect(await statusOf('/me')).toBe(500)
    setRandom(() => 0.07)
    expect(await statusOf('/me')).toBe(502)
    setRandom(() => 0.5)
    expect(await statusOf('/me')).toBe(200)
    await setHealth({ mode: 'flaky' })
    setRandom(() => 0.2)
    expect(await statusOf('/me')).toBe(503)
    expect(await apiClient.get(endpoints.health)).toMatchObject({ status: 'degraded' })
  })

  it('a scheduled outage goes down after 60s and comes back after 2 more minutes', async () => {
    const t0 = Date.now()
    await setHealth({ scheduleOutage: true })
    expect(await statusOf('/me')).toBe(200)
    const spy = vi.spyOn(Date, 'now')
    spy.mockReturnValue(t0 + 61_000)
    expect(await statusOf('/me')).toBe(503)
    spy.mockReturnValue(t0 + 181_000)
    expect(await statusOf('/me')).toBe(200)
    expect(read().health.schedule).toBeNull()
    spy.mockRestore()
  })

  it('picking a mode by hand cancels a scheduled outage, even one set in the same update', async () => {
    // Arrange
    await setHealth({ scheduleOutage: true })

    // Act
    await setHealth({ scheduleOutage: true, mode: 'degraded' })

    // Assert
    expect(read().health).toMatchObject({ mode: 'degraded', schedule: null })
  })

  it('maps paths to services', () => {
    expect(serviceOf('/fx/quotes')).toBe('fx')
    expect(serviceOf('/payments/PAY-1/approve')).toBe('payments')
    expect(serviceOf(`/entities/${ACME}/approvals`)).toBe('payments')
    expect(serviceOf('/applications/app-1/submit')).toBe('onboarding')
    expect(serviceOf('/entities')).toBeNull()
    expect(serviceOf(`/entities/${ACME}/accounts`)).toBeNull()
  })

  it('persists the mode', async () => {
    await setHealth({ mode: 'down' })
    reloadFromStorage()
    expect(read().health.mode).toBe('down')
  })
})

describe('demo settings', () => {
  it('stores the role in each entity, and it survives a refresh', async () => {
    // Arrange
    const update: DemoSettingsUpdate = { role: { entityId: ACME, role: 'Viewer' } }

    // Act
    const settings = await apiClient.send(endpoints.updateDemoSettings, update)
    reloadFromStorage()

    // Assert
    expect(settings.roles[ACME]).toBe('Viewer')
    expect(read().demo.roles[ACME]).toBe('Viewer')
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

  it('rejects a role or time speed it doesn’t know', async () => {
    // Act
    const badRole = await sendRaw('PUT', '/__demo/settings', { role: { entityId: ACME, role: 'Owner' } })
    const badSpeed = await sendRaw('PUT', '/__demo/settings', { timeSpeed: 'warp' })

    // Assert
    expect(badRole.status).toBe(400)
    expect(badSpeed.status).toBe(400)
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
