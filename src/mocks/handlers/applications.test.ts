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

const getApplication = (id: string) => apiClient.get(endpoints.application, undefined, { id })

describe('GET /applications/:id', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await getApplication('mu').then(() => undefined, (e: ApiError) => e)

    // Assert
    expect(error?.status).toBe(401)
  })

  it('answers with one of the user’s applications, and when it was last saved', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getApplication('mu')

    // Assert
    expect([mu.entityName, mu.reference, mu.status, mu.savedAt]).toEqual(['Mu Trading', 'APP-2026-0457', 'Draft', '2026-12-11T15:02:00Z'])
  })

  it('treats someone else’s application as not found', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await getApplication('northlight').then(() => undefined, (e: ApiError) => e)

    // Assert
    expect(error?.status).toBe(404)
  })
})

describe('POST /applications', () => {
  it('starts a Draft called “New entity”, with every section still to do', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const started = await apiClient.send(endpoints.startApplication, undefined)

    // Assert
    expect([started.entityName, started.status, started.kind]).toEqual(['New entity', 'Draft', undefined])
    expect(started.sections.every((s) => s.status === 'Not started')).toBe(true)
    expect(started.savedAt).toBe(started.startedAt)
  })

  it('lists the new application and its entity alongside the others', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const started = await apiClient.send(endpoints.startApplication, undefined)

    // Assert
    expect((await getApplications()).map((a) => a.id)).toContain(started.id)
    const entity = (await apiClient.get(endpoints.entities)).find((e) => e.id === started.id)
    expect([entity?.name, entity?.status, entity?.sectionsComplete, entity?.type]).toEqual(['New entity', 'Draft', 0, undefined])
  })
})
