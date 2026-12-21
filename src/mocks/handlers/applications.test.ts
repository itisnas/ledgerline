import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/api/client'
import { DEMO_EMAIL, endpoints } from '@/api/contract'
import { signInAs } from '@/test/session'
import { reset } from '../db'
import { handlers } from './index'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

const getApplications = () => apiClient.get(endpoints.applications)

describe('GET /applications', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await getApplications().then(() => undefined, (e: ApiError) => e)

    // Assert
    expect(error?.status).toBe(401)
  })

  it('lists every application Andrew has started, open and closed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await getApplications()

    // Assert
    expect(applications.map((a) => [a.entityName, a.status])).toEqual([
      ['Lambda Pay', 'More information needed'],
      ['Mu Trading', 'Draft'],
      ['Kappa Logistics', 'In review'],
      ['Theta Group', 'Approved'],
      ['Nu Ventures', 'Rejected'],
      ['Beta Industries', 'Approved'],
      ['Acme Corp', 'Approved'],
    ])
  })

  it('Lambda Pay has two requests open, and those sections need action', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const lambda = (await getApplications()).find((a) => a.id === 'lambda')

    // Assert
    expect(lambda?.requests.map((r) => r.section)).toEqual(['Documents', 'People'])
    const needingAction = lambda?.sections.filter((s) => s.status === 'Action required').map((s) => s.name)
    expect(needingAction).toEqual(['People', 'Documents'])
  })

  it('Sam sees only his own new application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const applications = await getApplications()

    // Assert
    expect(applications.map((a) => [a.entityName, a.status])).toEqual([['Northlight Studio', 'Draft']])
    expect(applications[0].sections.every((s) => s.status === 'Not started')).toBe(true)
  })
})
