import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/api/client'
import { retryDelay, shouldRetry } from '@/api/query-client'
import type { Me } from '@/api/types'
import { DB_KEY, read, reloadFromStorage, reset, write } from './db'
import { handlers } from './handlers'
import { api, idempotent } from './http'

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
beforeEach(() => {
  localStorage.clear()
  reset()
  writes = 0
})
afterEach(() => server.resetHandlers())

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
    const b = await apiClient.post<{ n: number }>('/__test/echo', {}, { idempotencyKey: a.key })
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
