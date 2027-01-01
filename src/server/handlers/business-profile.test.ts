import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Application, type BusinessProfileAnswers } from '@/contract'
import { MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { seenSection } from '@/test/seen'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('PUT /applications/:id/sections/business-profile', () => {
  const saveBusinessProfile = async (id: string, answers: BusinessProfileAnswers) =>
    apiClient.send(endpoints.saveBusinessProfile, answers, await seenSection(id, 'Business profile'))
  const failure = (id: string, answers: BusinessProfileAnswers) =>
    saveBusinessProfile(id, answers).then(
      () => undefined,
      (e: ApiError) => e,
    )
  const startDraft = () => apiClient.send(endpoints.startApplication, undefined)
  const sectionStatus = (application: Application) =>
    application.sections.find((s) => s.name === 'Business profile')?.status
  const OMEGA_PROFILE: BusinessProfileAnswers = {
    description: 'We supply fresh produce to restaurants in London.',
    industry: 'Wholesale trade',
    fundsSource: 'Revenue from trading',
    countries: ['United Kingdom', 'France'],
    currencies: ['GBP', 'EUR'],
    monthlyVolume: 'Under 100k',
    paymentsPerMonth: 'Under 50',
    purposes: ['Paying suppliers'],
  }

  it('every question answered completes the section', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveBusinessProfile(draft.id, OMEGA_PROFILE)

    // Assert
    expect([saved.businessProfile, sectionStatus(saved)]).toEqual([OMEGA_PROFILE, 'Complete'])
  })

  it('some questions answered leave it in progress, without the blank ones', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveBusinessProfile(draft.id, { industry: 'Retail', description: '  ', countries: [] })

    // Assert
    expect([saved.businessProfile, sectionStatus(saved)]).toEqual([{ industry: 'Retail' }, 'In progress'])
  })

  it('a description over 500 characters is a bad request', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure(MU, { description: 'x'.repeat(501) })

    // Assert
    expect(error?.status).toBe(400)
  })
})
