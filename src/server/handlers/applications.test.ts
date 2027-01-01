import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { businessProfileStatus } from '@/domain/onboarding/business-profile'
import { companyDetailsStatus } from '@/domain/onboarding/company-details'
import { completeKind } from '@/domain/onboarding/entity-type'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { seenSection } from '@/test/seen'
import { apiClient } from '@/web/api/client'
import { reset } from '../store/db'

startMockServer()

const getApplications = () => apiClient.get(endpoints.applications)
const getApplication = (id: string) => apiClient.get(endpoints.application, undefined, { id })

/** Every application in the list, whole. */
const everyApplication = async () => Promise.all((await getApplications()).map(({ id }) => getApplication(id)))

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
    const applications = await everyApplication()

    // Assert
    for (const application of applications) expect(application.kind).toBe(completeKind(application.entityType))
  })

  it('every application’s Company details status is the one its answers give', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await everyApplication()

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
    const applications = await everyApplication()

    // Assert
    for (const application of applications) {
      const section = application.sections.find((s) => s.name === 'Business profile')
      expect([application.id, section?.status]).toEqual([
        application.id,
        businessProfileStatus(application.businessProfile),
      ])
    }
  })

  it('leaves out what a list has no use for: people’s personal details, and the answers', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act: as it was sent, before the app's client drops what the contract doesn't name.
    const body = await (await sendRaw('GET', endpoints.applications.path)).text()

    // Assert
    expect(body).toContain('Kowalski')
    expect(body).not.toMatch(/amara[^"]*@|dateOfBirth|nationality|mobileNumber|homeAddress/)
    expect(body).not.toMatch(/"(entityType|companyDetails|businessProfile|documents|declarations|identity)"/)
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

describe('PATCH /applications/:id', () => {
  const rename = (id: string, entityName: string) =>
    apiClient.send(endpoints.updateApplication, { entityName }, { params: { id } })

  it('names the application and its entity, and marks it saved now', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const before = await getApplication(MU)

    // Act
    const renamed = await rename(MU, '  Mu Trading\n  Europe ')

    // Assert
    expect(renamed.entityName).toBe('Mu Trading Europe')
    expect(renamed.savedAt > before.savedAt).toBe(true)
    const entities = await apiClient.get(endpoints.entities)
    expect(entities.find((entity) => entity.id === MU)?.name).toBe('Mu Trading Europe')
  })

  it('a name the client gave stays when Company details brings another', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { id } = await apiClient.send(endpoints.startApplication, undefined)
    await rename(id, 'Our Leeds shop')

    // Act
    const saved = await apiClient.send(
      endpoints.saveCompanyDetails,
      { country: 'United Kingdom', tradingName: 'Omega Foods' },
      await seenSection(id, 'Company details'),
    )

    // Assert
    expect(saved.entityName).toBe('Our Leeds shop')
  })

  it('refuses an application compliance sent back: it is reviewed under its name', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const renamed = rename(LAMBDA, 'Lambda Payments')

    // Assert
    await expect(renamed).rejects.toMatchObject({ status: 409 })
  })

  it('refuses a field a client can’t set, and changes nothing', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const before = await getApplication(MU)

    // Act
    const response = await sendRaw('PATCH', `/applications/${MU}`, { entityName: 'Mu Europe', status: 'Approved' })

    // Assert
    expect(response.status).toBe(400)
    expect(await response.text()).toContain('status')
    expect(await getApplication(MU)).toEqual(before)
  })
})
