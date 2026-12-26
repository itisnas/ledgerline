import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, type FieldCheck, type OverrideRiskRequest } from '@/contract'
import { KAPPA, MU } from '@/server/seeds/entity-ids'
import {
  approve,
  check,
  claim,
  failure,
  FALSE_POSITIVE,
  getCase,
  overrideRisk,
  resolveHit,
} from '@/test/compliance-calls'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'

startMockServer()

const VERIFY_WEBSITE: FieldCheck = { section: 'Company details', field: 'website', verdict: 'Verified' }

describe('GET /compliance/applications/:id', () => {
  it('opens a case with its checks so far and its company on the register', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await getCase(KAPPA)

    // Assert
    expect(kappa.item).toMatchObject({ entityName: 'Kappa Logistics', reviewer: 'Nadia Karim' })
    expect(kappa.checks.filter((fieldCheck) => fieldCheck.verdict === 'Flagged').map(({ field }) => field)).toEqual([
      'registeredAddress',
      'proofOfAddress',
    ])
    expect(kappa.register?.registeredAddress).toBe('Unit 3, Trafford Park, Manchester, M17 1SN, United Kingdom')
  })

  it('answers 404 for an application compliance can’t see', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(getCase(MU))

    // Assert
    expect(status).toBe(404)
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(getCase(KAPPA))

    // Assert
    expect(status).toBe(403)
  })
})

describe('POST /compliance/applications/:id/checks', () => {
  it('records the reviewer’s check, replacing the field’s earlier one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const verifyAddress: FieldCheck = { section: 'Company details', field: 'registeredAddress', verdict: 'Verified' }

    // Act
    const kappa = await check(KAPPA, [VERIFY_WEBSITE, verifyAddress])

    // Assert
    const company = kappa.checks.filter((fieldCheck) => fieldCheck.section === 'Company details')
    expect(company.filter((fieldCheck) => fieldCheck.verdict === 'Flagged')).toEqual([])
    expect(company).toContainEqual(VERIFY_WEBSITE)
  })

  it('refuses a reviewer who doesn’t hold the case with 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(check(KAPPA, [VERIFY_WEBSITE]))

    // Assert
    expect(status).toBe(403)
  })

  const BAD_CHECKS: [string, FieldCheck][] = [
    ['a flag with nothing for the client to do', { section: 'Company details', field: 'website', verdict: 'Flagged' }],
    [
      'a verified field with a message',
      { section: 'Company details', field: 'website', verdict: 'Verified', message: 'Looks fine.' },
    ],
    ['a field the section doesn’t have', { section: 'Company details', field: 'favouriteColour', verdict: 'Verified' }],
  ]

  it.each(BAD_CHECKS)('refuses %s with 400', async (_case, badCheck) => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const response = await sendRaw('POST', `/compliance/applications/${KAPPA}/checks`, { checks: [badCheck] })

    // Assert
    expect(response.status).toBe(400)
  })
})

describe('screening', () => {
  it('runs when a case is claimed: a possible PEP match on its director, and a Sanctions match the mock list names', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim('omicron')
    const omicron = await getCase('omicron')

    // Assert
    expect(omicron.screening?.hits).toMatchObject([
      { list: 'Sanctions', profile: { name: 'Graham Whitlock' } },
      { list: 'PEP', profile: { name: 'Graham K. Whitlock' } },
    ])
    expect(omicron.risk.factors.at(-1)).toEqual({ name: 'Screening', value: '2 open hits', adds: 36 })
    // Still Medium, so its usual journey needs one approval.
    expect(omicron.item.risk).toBe('Medium')
  })

  it('hasn’t run on a case nobody has claimed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const omicron = await getCase('omicron')

    // Assert
    expect(omicron.screening).toBeUndefined()
    expect(omicron.risk.factors.at(-1)).toEqual({ name: 'Screening', value: 'Not run', adds: 0 })
  })

  it('has found Kappa’s possible PEP match, which makes it Medium risk (canvas CmpRisk)', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await getCase(KAPPA)

    // Assert
    expect(kappa.screening?.hits.map(({ id, resolution }) => [id, resolution])).toEqual([[`${KAPPA}-pep`, undefined]])
    expect(kappa.risk).toMatchObject({ score: 46, automatic: 'Medium' })
  })
})

describe('POST /compliance/screening-hits/:id/resolve', () => {
  it('closes the hit as the reviewer says, and the score drops with it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await resolveHit(`${KAPPA}-pep`, FALSE_POSITIVE)

    // Assert
    expect(kappa.screening?.hits[0].resolution).toMatchObject({ ...FALSE_POSITIVE, by: 'Nadia Karim' })
    expect(kappa.risk).toMatchObject({ score: 28, automatic: 'Low' })
    expect(kappa.item.risk).toBe('Low')
  })

  it('refuses a resolution without a note with 400', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const response = await sendRaw('POST', '/compliance/screening-hits/kappa-pep/resolve', {
      verdict: 'False positive',
      note: '  ',
    })

    // Assert
    expect(response.status).toBe(400)
  })

  it('refuses a reviewer who doesn’t hold the case with 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(resolveHit(`${KAPPA}-pep`, FALSE_POSITIVE))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses a hit already resolved with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await resolveHit(`${KAPPA}-pep`, FALSE_POSITIVE)

    // Act
    const status = await failure(resolveHit(`${KAPPA}-pep`, { ...FALSE_POSITIVE, verdict: 'True match' }))

    // Assert
    expect(status).toBe(409)
  })

  it('answers 404 for a hit that doesn’t exist', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(resolveHit('nobody-pep', FALSE_POSITIVE))

    // Assert
    expect(status).toBe(404)
  })
})

describe('POST /compliance/applications/:id/risk-override', () => {
  const HIGH: OverrideRiskRequest = { rating: 'High', reason: 'Cash-heavy customers the factors don’t see.' }

  it('lets a lead set the rating, kept beside the automatic one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await overrideRisk(KAPPA, HIGH)

    // Assert
    expect(kappa.risk).toMatchObject({ automatic: 'Medium', override: { ...HIGH, by: 'Nadia Karim' } })
    expect(kappa.item.risk).toBe('High')
  })

  it('refuses an analyst with 403: only leads override', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(overrideRisk('rho', HIGH))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses with 409 once the case has an approval: it would change how many it needs', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await claim('sigma')
    await finishReview('sigma')
    await approve('sigma')

    // Act
    await signInAs(DEMO_EMAIL.nadia)
    const status = await failure(overrideRisk('sigma', { rating: 'Low', reason: 'Volumes are smaller than declared.' }))

    // Assert
    expect(status).toBe(409)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(overrideRisk('kestrel', HIGH))

    // Assert
    expect(status).toBe(409)
  })

  it('refuses an override without a reason with 400', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const response = await sendRaw('POST', `/compliance/applications/${KAPPA}/risk-override`, {
      rating: 'High',
      reason: '',
    })

    // Assert
    expect(response.status).toBe(400)
  })
})
