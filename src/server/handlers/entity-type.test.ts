import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Application, type EntityTypeAnswers } from '@/contract'
import { KAPPA, LAMBDA, MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('PUT /applications/:id/sections/entity-type', () => {
  const saveEntityType = (id: string, answers: EntityTypeAnswers) =>
    apiClient.send(endpoints.saveEntityType, answers, { params: { id } })
  const startDraft = () => apiClient.send(endpoints.startApplication, undefined)
  const sectionStatus = (application: Application) => application.sections.find((s) => s.name === 'Entity type')?.status
  const entityOf = async (id: string) => (await apiClient.get(endpoints.entities)).find((e) => e.id === id)

  it('needs a signed-in user', async () => {
    // Act
    const error = await saveEntityType(MU, { business: 'Sole trader' }).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(401)
  })

  it('gives a new application and its entity one short id (ent_ and eight random characters), so its address names no business', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const draft = await startDraft()

    // Assert
    expect(draft.id).toMatch(/^ent_[a-z0-9]{8}$/)
    expect((await entityOf(draft.id))?.id).toBe(draft.id)
  })

  it('a full answer completes the section, names the kind and types the entity', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, { business: 'Private limited company' })

    // Assert
    expect([sectionStatus(saved), saved.kind, saved.entityType]).toEqual([
      'Complete',
      'Private limited company',
      { business: 'Private limited company' },
    ])
    expect(saved.savedAt >= draft.savedAt).toBe(true)
    expect((await entityOf(draft.id))?.type).toBe('Company')
  })

  it('types a sole trader’s entity as Sole trader', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    await saveEntityType(draft.id, { business: 'Sole trader' })

    // Assert
    expect((await entityOf(draft.id))?.type).toBe('Sole trader')
  })

  it('a fintech without its licence is still in progress, with no kind yet', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, { business: 'Fintech', regulator: 'Financial Conduct Authority (UK)' })

    // Assert
    expect([sectionStatus(saved), saved.kind]).toEqual(['In progress', undefined])
    expect((await entityOf(draft.id))?.type).toBeUndefined()
  })

  it('a fintech with its licence is complete, and its kind names the licence', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, {
      business: 'Fintech',
      licenceType: 'E-money institution (EMI)',
      regulator: 'Financial Conduct Authority (UK)',
      licenceNumber: '900123',
      holdsClientMoney: true,
    })

    // Assert
    expect([sectionStatus(saved), saved.kind]).toEqual(['Complete', 'Fintech (EMI)'])
    expect((await entityOf(draft.id))?.type).toBe('Fintech')
  })

  it('keeps only the answers that apply to the chosen kind', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, {
      business: 'Fund or holding company',
      licenceNumber: '900123',
      fundAdministrator: 'Harbour Fund Services',
      investorTypes: ['Professional investors'],
    })

    // Assert
    expect(saved.entityType).toEqual({
      business: 'Fund or holding company',
      fundAdministrator: 'Harbour Fund Services',
      investorTypes: ['Professional investors'],
    })

    expect(sectionStatus(saved)).toBe('Complete')
  })

  it('treats someone else’s application as not found', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await saveEntityType(MU, { business: 'Sole trader' }).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(404)
  })

  it('refuses changes once the application is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await saveEntityType(KAPPA, { business: 'Sole trader' }).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([409, 'This application can’t be changed now'])
  })

  it('takes changes again once compliance asks for more information', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveEntityType(LAMBDA, { business: 'Sole trader' })

    // Assert
    expect([saved.status, saved.entityType.business]).toEqual(['More information needed', 'Sole trader'])
  })
})
