import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { reset } from '../store/db'
import { handlers } from './index'
import { signInAs } from '@/test/session'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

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
    expect(byId.get('gamma')).toMatchObject({ type: 'Sub-account', parentId: 'beta' })
    expect(byId.get('mu')).toMatchObject({ status: 'Draft', sectionsComplete: 2 })
  })
})
