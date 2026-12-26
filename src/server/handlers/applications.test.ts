import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { businessProfileStatus } from '@/domain/onboarding/business-profile'
import {
  DEMO_EMAIL,
  endpoints,
  type Application,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type EntityTypeAnswers,
} from '@/contract'
import { companyDetailsProblems, companyDetailsStatus } from '@/domain/onboarding/company-details'
import { completeKind } from '@/domain/onboarding/entity-type'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { reset } from '../store/db'
import { KAPPA, LAMBDA, MU, NORTHLIGHT } from '@/server/seeds/entity-ids'

startMockServer()

const getApplications = () => apiClient.get(endpoints.applications)

describe('GET /applications', () => {
  describe('seeded a week after the canvas’s day', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T08:00:00Z'), shouldAdvanceTime: true })
      reset()
    })
    afterEach(() => vi.useRealTimers())

    it('moves every seeded date a week on, so the demo’s ages read as on the boards', async () => {
      // Arrange
      await signInAs(DEMO_EMAIL.andrew)

      // Act
      const applications = await getApplications()

      // Assert
      expect(applications.find((a) => a.entityName === 'Kappa Logistics')?.submittedAt).toBe('2026-12-15T09:00:00.000Z')
    })
  })

  it('needs a signed-in user', async () => {
    // Act
    const error = await getApplications().then(
      () => undefined,
      (e: ApiError) => e,
    )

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
    const lambda = (await getApplications()).find((a) => a.id === LAMBDA)

    // Assert
    expect(lambda?.requests.map((r) => r.section)).toEqual(['Documents', 'People'])
    const needingAction = lambda?.sections.filter((s) => s.status === 'Action required').map((s) => s.name)
    expect(needingAction).toEqual(['People', 'Documents'])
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
  it('needs a signed-in user', async () => {
    // Act
    const error = await getApplication(MU).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(401)
  })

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

  it('Mu Trading’s Company details are left for the demo to fill in', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getApplication(MU)

    // Assert
    expect([mu.companyDetails, mu.sections.find((s) => s.name === 'Company details')?.status]).toEqual([
      {},
      'Not started',
    ])
  })

  it('treats someone else’s application as not found', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await getApplication(NORTHLIGHT).then(
      () => undefined,
      (e: ApiError) => e,
    )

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

describe('GET /companies-house/search', () => {
  const search = (q: string) => apiClient.get(endpoints.searchCompaniesHouse, undefined, { q })
  const failure = (q: string) =>
    search(q).then(
      () => undefined,
      (e: ApiError) => e,
    )

  it('needs a signed-in user', async () => {
    // Act
    const error = await failure('Mu Trading')

    // Assert
    expect(error?.status).toBe(401)
  })

  it('finds companies by name, whatever the case, with the register’s details', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const results = await search('mu trad')

    // Assert
    expect(results.map((c) => [c.legalName, c.status])).toEqual([
      ['MU TRADING LTD', 'Active'],
      ['MU TRADING GROUP LIMITED', 'Dissolved'],
    ])
    expect(results[0]).toMatchObject({ companyNumber: '14829377', incorporatedOn: '2021-03-03', town: 'Leeds' })
  })

  it('finds a company by its number', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const results = await search('09917')

    // Assert
    expect(results.map((c) => c.legalName)).toEqual(['MUTRADE SOLUTIONS LTD'])
  })

  it('needs at least 3 characters', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure('mu')

    // Assert
    expect(error?.status).toBe(400)
  })
})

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

describe('PUT /applications/:id/sections/business-profile', () => {
  const saveBusinessProfile = (id: string, answers: BusinessProfileAnswers) =>
    apiClient.send(endpoints.saveBusinessProfile, answers, { params: { id } })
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

  it('needs a signed-in user', async () => {
    // Act
    const error = await failure(MU, { industry: 'Retail' })

    // Assert
    expect(error?.status).toBe(401)
  })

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

  it('can’t change an application that is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure(KAPPA, OMEGA_PROFILE)

    // Assert
    expect(error?.status).toBe(409)
  })

  it('can’t change someone else’s application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await failure(MU, OMEGA_PROFILE)

    // Assert
    expect(error?.status).toBe(404)
  })
})
