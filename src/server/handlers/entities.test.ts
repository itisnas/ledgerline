import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, MU, THETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

const getEntities = () => apiClient.get(endpoints.entities)

describe('GET /entities', () => {
  it('answers with the role Demo controls chose for Andrew, and what waits for that role', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'viewer' } })

    // Act
    const acme = (await getEntities()).find((entity) => entity.id === ACME)

    // Assert
    expect([acme?.role, acme?.awaitingApproval]).toEqual(['viewer', { payments: 0, batches: 0 }])
  })

  it('sends Andrew’s own approval limit, and nobody else’s', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const response = await sendRaw('GET', '/entities')

    // Assert
    const [acme] = await response.json()
    expect(acme).toMatchObject({ id: ACME, approvalLimit: 250_000_00 })
    expect(acme).not.toHaveProperty('colleagues')
  })

  it('says what waits for Andrew’s approval in each live entity, and nothing for an application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    const waiting = new Map(entities.map((e) => [e.id, e.awaitingApproval]))
    expect(waiting.get(ACME)).toEqual({ payments: 3, batches: 1 })
    expect(waiting.get(THETA)).toEqual({ payments: 0, batches: 0 })
    expect(waiting.get(MU)).toBeUndefined()
  })
})
