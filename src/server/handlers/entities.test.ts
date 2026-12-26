import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, BETA, GAMMA, MU, THETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

const getEntities = () => apiClient.get(endpoints.entities)

describe('GET /entities', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await getEntities().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(401)
  })

  it('lists all 13 seeded entities in the dashboard’s order', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    expect(entities.map((e) => e.name)).toEqual([
      'Acme Corp',
      'Beta Industries',
      'Gamma Services',
      'Epsilon Systems',
      'Zeta Holdings',
      'Theta Group',
      'Kappa Logistics',
      'Lambda Pay',
      'Mu Trading',
      'Nu Ventures',
      'Delta Solutions',
      'Eta Enterprises',
      'Iota Investments',
    ])
  })

  it('Gamma Services is a sub-account of Beta Industries, and Mu Trading is 2 of 7 sections in', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    const byId = new Map(entities.map((e) => [e.id, e]))
    expect(byId.get(GAMMA)).toMatchObject({ type: 'Sub-account', parentId: BETA })
    expect(byId.get(MU)).toMatchObject({ status: 'Draft', sectionsComplete: 2 })
  })

  it('answers with the role Demo controls chose for Andrew, and what waits for that role', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'Viewer' } })

    // Act
    const acme = (await getEntities()).find((entity) => entity.id === ACME)

    // Assert
    expect([acme?.role, acme?.awaitingApproval]).toEqual(['Viewer', { payments: 0, batches: 0 }])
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
