import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type DemoSettingsUpdate } from '@/contract'
import { read } from './store/db'
import { refreshPage, startMockServer } from '@/test/mock-server'
import { sendRaw, statusOf } from '@/test/raw-request'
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
