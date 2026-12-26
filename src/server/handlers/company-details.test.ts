import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Application, type CompanyDetailsAnswers } from '@/contract'
import { companyDetailsProblems } from '@/domain/onboarding/company-details'
import { KAPPA, MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('PUT /applications/:id/sections/company-details', () => {
  const saveCompanyDetails = (id: string, answers: CompanyDetailsAnswers) =>
    apiClient.send(endpoints.saveCompanyDetails, answers, { params: { id } })
  const failure = (id: string, answers: CompanyDetailsAnswers) =>
    saveCompanyDetails(id, answers).then(
      () => undefined,
      (e: ApiError) => e,
    )
  const startDraft = () => apiClient.send(endpoints.startApplication, undefined)
  const sectionStatus = (application: Application) =>
    application.sections.find((s) => s.name === 'Company details')?.status
  const HOW_OMEGA_TRADES = { tradingName: 'Omega Foods', phoneCode: '+44', phoneNumber: '113 496 0000' }

  it('needs a signed-in user', async () => {
    // Act
    const error = await failure(MU, { country: 'United Kingdom' })

    // Assert
    expect(error?.status).toBe(401)
  })

  it('a company picked from the register keeps the register’s details, whatever the body says', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveCompanyDetails(draft.id, {
      country: 'United Kingdom',
      source: 'Companies House',
      companyNumber: '09917342',
      legalName: 'SOMETHING ELSE LTD',
      ...HOW_OMEGA_TRADES,
    })

    // Assert
    expect(saved.companyDetails).toMatchObject({
      legalName: 'MUTRADE SOLUTIONS LTD',
      registeredAddress: '7 Temple Quay, Bristol, BS1 6DZ, United Kingdom',
    })
    expect(sectionStatus(saved)).toBe('Complete')
  })

  it('names a new entity after how it trades', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveCompanyDetails(draft.id, { country: 'United Kingdom', ...HOW_OMEGA_TRADES })

    // Assert
    expect(saved.entityName).toBe('Omega Foods')
    const entities = await apiClient.get(endpoints.entities)
    expect(entities.find((e) => e.id === draft.id)?.name).toBe('Omega Foods')
  })

  it('a company number not on the register is a validation error on that field', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure(MU, {
      country: 'United Kingdom',
      source: 'Companies House',
      companyNumber: '00000000',
    })

    // Assert
    expect([error?.status, error?.problem?.errors]).toEqual([
      422,
      { companyNumber: 'That company isn’t on the Companies House register' },
    ])
  })

  it('keeps the name of an entity that already has one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { companyDetails } = await apiClient.get(endpoints.application, undefined, { id: MU })

    // Act
    const saved = await saveCompanyDetails(MU, { ...companyDetails, tradingName: undefined })

    // Assert
    expect(saved.entityName).toBe('Mu Trading')
  })

  it('details entered by hand outside the UK complete the section; a trading address the same as registered isn’t kept', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()

    // Act
    const saved = await saveCompanyDetails(draft.id, {
      country: 'Ireland',
      legalName: 'Omega Foods Limited',
      companyNumber: '698123',
      incorporatedOn: '2022-04-01',
      registeredAddress: '2 Grand Canal Square, Dublin 2, Ireland',
      tradingAddressSame: true,
      tradingAddress: 'An old answer',
      ...HOW_OMEGA_TRADES,
    })

    // Assert
    expect(saved.companyDetails).toMatchObject({ source: 'Entered', tradingAddressSame: true })
    expect(saved.companyDetails.tradingAddress).toBeUndefined()
    expect(sectionStatus(saved)).toBe('Complete')
  })

  it('an incorporation date entered in the future is a problem on that field', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await startDraft()
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

    // Act
    const saved = await saveCompanyDetails(draft.id, {
      country: 'Ireland',
      legalName: 'Omega Foods Limited',
      companyNumber: '698123',
      incorporatedOn: tomorrow,
      registeredAddress: '2 Grand Canal Square, Dublin 2, Ireland',
      tradingAddressSame: true,
      ...HOW_OMEGA_TRADES,
    })

    // Assert
    expect(sectionStatus(saved)).toBe('In progress')
    expect(companyDetailsProblems(saved.companyDetails)).toEqual([
      { field: 'incorporatedOn', message: 'Enter the date the company was incorporated, which can’t be in the future' },
    ])
  })

  it('a website that isn’t a full web address leaves the section in progress', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { companyDetails } = await apiClient.get(endpoints.application, undefined, { id: MU })

    // Act
    const saved = await saveCompanyDetails(MU, { ...companyDetails, website: 'mutrading' })

    // Assert
    expect(sectionStatus(saved)).toBe('In progress')
  })

  it('can’t change an application that is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure(KAPPA, { country: 'United Kingdom' })

    // Assert
    expect(error?.status).toBe(409)
  })

  it('can’t change someone else’s application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await failure(MU, { country: 'United Kingdom' })

    // Assert
    expect(error?.status).toBe(404)
  })
})
