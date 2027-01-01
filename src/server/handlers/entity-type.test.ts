import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Application, type EntityTypeAnswers } from '@/contract'
import { LAMBDA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { seenSection } from '@/test/seen'
import { apiClient } from '@/web/api/client'

startMockServer()

describe('PUT /applications/:id/sections/entity-type', () => {
  const saveEntityType = async (id: string, answers: EntityTypeAnswers) =>
    apiClient.send(endpoints.saveEntityType, answers, await seenSection(id, 'Entity type'))
  const startDraft = () => apiClient.send(endpoints.startApplication, undefined)
  const sectionStatus = (application: Application) => application.sections.find((s) => s.name === 'Entity type')?.status
  const entityOf = async (id: string) => (await apiClient.get(endpoints.entities)).find((e) => e.id === id)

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
    const saved = await saveEntityType(draft.id, { business: 'private_limited_company' })

    // Assert
    expect([sectionStatus(saved), saved.kind, saved.entityType]).toEqual([
      'complete',
      'private_limited_company',
      { business: 'private_limited_company' },
    ])
    expect(saved.savedAt >= draft.savedAt).toBe(true)
    expect((await entityOf(draft.id))?.type).toBe('company')
  })

  it('types a sole trader’s entity as Sole trader', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    await saveEntityType(draft.id, { business: 'sole_trader' })

    // Assert
    expect((await entityOf(draft.id))?.type).toBe('sole_trader')
  })

  it('a fintech without its licence is still in progress, with no kind yet', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, { business: 'fintech', regulator: 'fca' })

    // Assert
    expect([sectionStatus(saved), saved.kind]).toEqual(['in_progress', undefined])
    expect((await entityOf(draft.id))?.type).toBeUndefined()
  })

  it('a fintech with its licence is complete, and its kind names the licence', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, {
      business: 'fintech',
      licenceType: 'e_money_institution',
      regulator: 'fca',
      licenceNumber: '900123',
      holdsClientMoney: true,
    })

    // Assert
    expect([sectionStatus(saved), saved.kind]).toEqual(['complete', 'fintech_e_money_institution'])
    expect((await entityOf(draft.id))?.type).toBe('fintech')
  })

  it('keeps only the answers that apply to the chosen kind', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveEntityType(draft.id, {
      business: 'fund_or_holding_company',
      licenceNumber: '900123',
      fundAdministrator: 'Harbour Fund Services',
      investorTypes: ['professional'],
    })

    // Assert
    expect(saved.entityType).toEqual({
      business: 'fund_or_holding_company',
      fundAdministrator: 'Harbour Fund Services',
      investorTypes: ['professional'],
    })

    expect(sectionStatus(saved)).toBe('complete')
  })

  it('takes changes again once compliance asks for more information', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveEntityType(LAMBDA, { business: 'sole_trader' })

    // Assert
    expect([saved.status, saved.entityType.business]).toEqual(['more_information_needed', 'sole_trader'])
  })
})
