import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/api/client'
import { retryDelay, shouldRetry } from '@/api/query-client'
import { DEMO_EMAIL, type DemoSettings, type DemoSettingsUpdate, type Me } from '@/api/types'
import { DB_KEY, read, reloadFromStorage, reset, write } from './db'
import { handlers } from './handlers'
import { serviceOf } from './health'
import { api, idempotent } from './http'
import { setRandom } from './random'
import { signInAs } from '@/test/session'

const status = (path: string) => apiClient.get(path).then(() => 200, (e: ApiError) => e.status)

let writes = 0
const server = setupServer(
  ...handlers,
  // Test-only endpoints to exercise the shared plumbing.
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
    const me = await apiClient.get<Me>('/me')
    expect(me).toMatchObject({ name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk', kind: 'client' })
  })

  it('GET /me is 401 when signed out', async () => {
    write((db) => {
      db.sessionUserId = null
    })
    await expect(apiClient.get('/me')).rejects.toMatchObject({ status: 401 })
  })

  it('GET /health reports every service', async () => {
    expect(await apiClient.get('/health')).toMatchObject({ status: 'ok', services: { payments: 'ok', fx: 'ok', onboarding: 'ok' } })
  })

  it('every POST carries an Idempotency-Key, and a repeated key replays without writing twice', async () => {
    const a = await apiClient.post<{ n: number; key: string }>('/__test/echo', {})
    expect(a.key).toMatch(/^[0-9a-f-]{36}$/)
    const b = await apiClient.post<{ n: number }>('/__test/echo', {}, a.key)
    expect(b).toEqual(a)
    expect(writes).toBe(1)
    const c = await apiClient.post<{ n: number }>('/__test/echo', {})
    expect(c.n).toBe(2)
  })

  it('rejects a POST without an Idempotency-Key', async () => {
    const res = await fetch(new URL(api('/__test/echo'), location.origin), { method: 'POST' })
    expect(res.status).toBe(400)
    expect(writes).toBe(0)
  })

  it('turns problem+json into an ApiError with field errors', async () => {
    const err = await apiClient.get('/__test/problem').catch((e: unknown) => e)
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
    localStorage.setItem(DB_KEY, JSON.stringify({ version: 1, sessionUserId: 'u-andrew' }))
    reloadFromStorage()
    const seededAt = read().seededAt

    // Act
    reloadFromStorage()

    // Assert
    expect(read().seededAt).toBe(seededAt)
    expect(JSON.parse(localStorage.getItem(DB_KEY)!).users).toHaveLength(4)
    expect(read().sessionUserId).toBe('u-andrew')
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
  const setHealth = (body: object) => apiClient.put('/__demo/health', body)

  it('Down: every /api request is 503 with Retry-After 30; /health and /__demo still answer', async () => {
    await setHealth({ mode: 'down' })
    const err = (await apiClient.get('/me').catch((e: unknown) => e)) as ApiError
    expect(err.status).toBe(503)
    expect(err.retryAfter).toBe(30)
    expect(await apiClient.get('/health')).toMatchObject({ status: 'down' })
    expect(await apiClient.get('/__demo/health')).toMatchObject({ mode: 'down' })
  })

  it('Partial outage fails only the chosen service', async () => {
    await setHealth({ mode: 'partial', partialService: 'payments' })
    expect(await status('/entities/acme/payments')).toBe(503)
    expect(await status('/me')).toBe(200)
    expect(await apiClient.get('/health')).toMatchObject({ status: 'degraded', services: { payments: 'down', fx: 'ok' } })
  })

  it('Degraded injects 500/502 for 10% of requests; Flaky 503 for 30%', async () => {
    await setHealth({ mode: 'degraded' })
    setRandom(() => 0.02)
    expect(await status('/me')).toBe(500)
    setRandom(() => 0.07)
    expect(await status('/me')).toBe(502)
    setRandom(() => 0.5)
    expect(await status('/me')).toBe(200)
    await setHealth({ mode: 'flaky' })
    setRandom(() => 0.2)
    expect(await status('/me')).toBe(503)
    expect(await apiClient.get('/health')).toMatchObject({ status: 'degraded' })
  })

  it('a scheduled outage goes down after 60s and comes back after 2 more minutes', async () => {
    const t0 = Date.now()
    await setHealth({ scheduleOutage: true })
    expect(await status('/me')).toBe(200)
    const spy = vi.spyOn(Date, 'now')
    spy.mockReturnValue(t0 + 61_000)
    expect(await status('/me')).toBe(503)
    spy.mockReturnValue(t0 + 181_000)
    expect(await status('/me')).toBe(200)
    expect(read().health.schedule).toBeNull()
    spy.mockRestore()
  })

  it('maps paths to services', () => {
    expect(serviceOf('/fx/quotes')).toBe('fx')
    expect(serviceOf('/payments/PAY-1/approve')).toBe('payments')
    expect(serviceOf('/entities/acme/approvals')).toBe('payments')
    expect(serviceOf('/applications/app-1/submit')).toBe('onboarding')
    expect(serviceOf('/entities')).toBe('onboarding')
    expect(serviceOf('/entities/acme/accounts')).toBeNull()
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
    const update: DemoSettingsUpdate = { role: { entityId: 'acme', role: 'Viewer' } }

    // Act
    const settings = await apiClient.put<DemoSettings>('/__demo/settings', update)
    reloadFromStorage()

    // Assert
    expect(settings.roles.acme).toBe('Viewer')
    expect(read().demo.roles.acme).toBe('Viewer')
  })

  it('Fast time speed runs backend timers 5× faster: a scheduled outage starts after 12s and lasts 24s', async () => {
    // Arrange
    const t0 = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(t0)
    await apiClient.put('/__demo/settings', { timeSpeed: 'fast' })
    await apiClient.put('/__demo/health', { scheduleOutage: true })

    // Act
    clock.mockReturnValue(t0 + 13_000)
    const during = await status('/me')
    clock.mockReturnValue(t0 + 37_000)
    const after = await status('/me')

    // Assert
    expect(during).toBe(503)
    expect(after).toBe(200)
  })

  it('rejects a role or time speed it doesn’t know', async () => {
    // Act
    const badRole = apiClient.put('/__demo/settings', { role: { entityId: 'acme', role: 'Owner' } })
    const badSpeed = apiClient.put('/__demo/settings', { timeSpeed: 'warp' })

    // Assert
    await expect(badRole).rejects.toMatchObject({ status: 400 })
    await expect(badSpeed).rejects.toMatchObject({ status: 400 })
    expect(read().demo).toEqual({ roles: {}, timeSpeed: 'normal' })
  })

  it('Reset demo data reseeds the database and sets health to Healthy', async () => {
    // Arrange
    await apiClient.put('/__demo/settings', { role: { entityId: 'acme', role: 'Viewer' }, timeSpeed: 'fast' })
    await apiClient.put('/__demo/health', { mode: 'down' })

    // Act
    await apiClient.post('/__demo/reset')

    // Assert
    expect(read().health.mode).toBe('healthy')
    expect(read().demo).toEqual({ roles: {}, timeSpeed: 'normal' })
  })

  it('Reset demo data keeps the presenter signed in', async () => {
    // Act
    await apiClient.post('/__demo/reset')

    // Assert
    expect((await apiClient.get<Me>('/me')).id).toBe('u-andrew')
  })
})
