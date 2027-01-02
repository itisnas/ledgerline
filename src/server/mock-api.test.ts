import { http, HttpResponse } from 'msw'
import { z } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type Endpoint } from '@/contract'
import { api } from './http'
import { idempotent } from './idempotency'
import { ACME } from './seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { signal } from '@/test/signal'
import { signOut } from '@/web/api/auth'

// Test-only endpoints to exercise the shared plumbing.
const echo: Endpoint<{ n: number; key: string | null }, object> = {
  method: 'POST',
  path: '/__test/echo',
  access: 'public',
  summary: 'Counts writes and echoes the Idempotency-Key.',
  body: z.object({}),
  response: z.object({ n: z.number(), key: z.string().nullable() }),
}

const failsWithProblem: Endpoint<unknown> = {
  method: 'GET',
  path: '/__test/problem',
  access: 'public',
  summary: 'Always a 422.',
  response: z.unknown(),
}

let writes = 0
/** What the next write waits for before it answers. */
let held: Promise<void> | undefined

startMockServer(
  http.post(
    api('/__test/echo'),
    idempotent(async ({ request }) => {
      writes++
      const n = writes
      const hold = held
      held = undefined
      await hold

      return HttpResponse.json({ n, key: request.headers.get('Idempotency-Key') }, { status: 201 })
    }),
  ),
  http.get(api('/__test/problem'), () =>
    HttpResponse.json(
      { code: 'insufficient_funds', title: 'Check the amount', status: 422, errors: { amount: 'Enter an amount' } },
      { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
    ),
  ),
)

/** A write that is still running, until `finish` lets it answer. */
async function startWrite(idempotencyKey: string) {
  const release = signal()
  held = release.promise
  const answer = apiClient.send(echo, {}, { idempotencyKey })
  await vi.waitFor(() => expect(writes).toBe(1))

  const finish = () => {
    release.resolve()

    return answer
  }

  return { finish }
}

beforeEach(async () => {
  // These tests use /me as an ordinary endpoint, so Andrew is signed in.
  await signInAs(DEMO_EMAIL.andrew)
  writes = 0
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('mock API', () => {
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

  it('a POST that creates something answers 201, and so does its repeat', async () => {
    // Arrange
    const requestSubAccount = () =>
      fetch(new URL(api(endpoints.requestSubAccount.path), location.origin), {
        method: 'POST',
        headers: { 'Idempotency-Key': 'labs' },
        body: JSON.stringify({ entityId: ACME, name: 'Acme Labs', purpose: 'subsidiary', currency: 'GBP' }),
      })
    const first = await requestSubAccount()

    // Act
    const repeat = await requestSubAccount()

    // Assert
    expect([first.status, repeat.status]).toEqual([201, 201])
    expect(repeat.headers.get('Idempotent-Replayed')).toBe('true')
  })

  it('a repeat is refused while the first is still running, then gets the first answer', async () => {
    // Arrange
    const repeat = () => apiClient.send(echo, {}, { idempotencyKey: 'twice' })
    const { finish } = await startWrite('twice')

    // Act
    const tooSoon = await repeat().catch((e: unknown) => e)
    const first = await finish()

    // Assert
    expect(tooSoon).toMatchObject({ status: 409, problem: { code: 'idempotency_key_in_use' } })
    expect(await repeat()).toEqual(first)
    expect(writes).toBe(1)
  })

  it('a different request with the key of one still running is told the key is taken', async () => {
    // Arrange
    const { finish } = await startWrite('taken')

    // Act
    const other = await apiClient.send(echo, { other: true }, { idempotencyKey: 'taken' }).catch((e: unknown) => e)
    await finish()

    // Assert
    expect(other).toMatchObject({ status: 422, problem: { code: 'idempotency_key_reused' } })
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

  it('a key used on one path is a new write on another', async () => {
    // Arrange
    await apiClient.send(echo, {}, { idempotencyKey: 'shared' })

    // Act
    const application = await apiClient.send(endpoints.startApplication, undefined, { idempotencyKey: 'shared' })

    // Assert
    expect(application.status).toBe('draft')
  })

  it('a key another user sent is a new write', async () => {
    // Arrange
    await apiClient.send(echo, {}, { idempotencyKey: 'shared' })
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const answer = await apiClient.send(echo, {}, { idempotencyKey: 'shared' })

    // Assert
    expect(answer.n).toBe(2)
  })

  it('a signed-out caller never sees what a key was answered with', async () => {
    // Arrange
    await apiClient.send(endpoints.startApplication, undefined, { idempotencyKey: 'andrews' })
    await signOut()

    // Act
    const result = apiClient.send(endpoints.startApplication, undefined, { idempotencyKey: 'andrews' })

    // Assert
    await expect(result).rejects.toMatchObject({ status: 401 })
  })

  it('a POST refused while signed out goes through with the same key after signing in', async () => {
    // Arrange
    const send = () => apiClient.send(endpoints.startApplication, undefined, { idempotencyKey: 'early' })
    await signOut()
    const refusal = await send().catch((e: unknown) => e)
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const application = await send()

    // Assert
    expect(refusal).toMatchObject({ status: 401 })
    expect(application.status).toBe('draft')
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
