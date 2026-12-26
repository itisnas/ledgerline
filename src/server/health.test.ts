import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, SERVICES, type DemoHealthUpdate } from '@/contract'
import { read } from './store/db'
import { refreshPage, startMockServer } from '@/test/mock-server'
import { statusOf } from '@/test/raw-request'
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
