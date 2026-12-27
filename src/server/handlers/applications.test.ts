import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { businessProfileStatus } from '@/domain/onboarding/business-profile'
import { companyDetailsStatus } from '@/domain/onboarding/company-details'
import { completeKind } from '@/domain/onboarding/entity-type'
import { MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { reset } from '../store/db'

startMockServer()

const getApplications = () => apiClient.get(endpoints.applications)

describe('GET /applications', () => {
  describe('seeded a week after the canvas’s day', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T08:00:00Z'), shouldAdvanceTime: true })
      reset()
    })
    it('moves every seeded date a week on, so the demo’s ages read as on the boards', async () => {
      // Arrange
      await signInAs(DEMO_EMAIL.andrew)

      // Act
      const applications = await getApplications()

      // Assert
      expect(applications.find((a) => a.entityName === 'Kappa Logistics')?.submittedAt).toBe('2026-12-15T09:00:00.000Z')
    })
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

  it('every application’s kind is the one its Entity type answers give', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await getApplications()

    // Assert
    for (const application of applications) expect(application.kind).toBe(completeKind(application.entityType))
  })

  it('every application’s Company details status is the one its answers give', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await getApplications()

    // Assert
    for (const application of applications) {
      const section = application.sections.find((s) => s.name === 'Company details')
      expect([application.id, section?.status]).toEqual([
        application.id,
        companyDetailsStatus(application.companyDetails),
      ])
    }
  })

  it('every application’s Business profile status is the one its answers give', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await getApplications()

    // Assert
    for (const application of applications) {
      const section = application.sections.find((s) => s.name === 'Business profile')
      expect([application.id, section?.status]).toEqual([
        application.id,
        businessProfileStatus(application.businessProfile),
      ])
    }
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
  it('answers with one of the user’s applications, and when it was last saved', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getApplication(MU)

    // Assert
    expect([mu.entityName, mu.reference, mu.status, mu.savedAt]).toEqual([
      'Mu Trading',
      'APP-2026-0457',
      'Draft',
      '2026-12-11T15:02:00Z',
    ])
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
    expect([entity?.name, entity?.status, entity?.sectionsComplete, entity?.type]).toEqual([
      'New entity',
      'Draft',
      0,
      undefined,
    ])
  })

  it('refuses compliance staff: only a client can start one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const started = apiClient.send(endpoints.startApplication, undefined)

    // Assert
    await expect(started).rejects.toMatchObject({ status: 403 })
  })
})
