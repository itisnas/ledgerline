import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import {
  DEMO_EMAIL,
  endpoints,
  type FieldCheck,
  type OverrideRiskRequest,
  type RejectRequest,
  type ResolveHitRequest,
  type SendInfoRequest,
} from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { finishMuSections } from '@/test/finish-mu'
import { finishReview } from '@/test/finish-review'
import { answerLambdasRequests } from '@/test/answer-lambda'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { read, reset } from '../store/db'
import { handlers } from './index'
import { KAPPA, LAMBDA, MU, NU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

const getQueue = () => apiClient.get(endpoints.complianceQueue)

const claim = (id: string) => apiClient.send(endpoints.claimApplication, undefined, { params: { id } })

const approve = (id: string, note = 'Everything checks out.') =>
  apiClient.send(endpoints.approveApplication, { note }, { params: { id } })

const assign = (id: string, reviewer: string) =>
  apiClient.send(endpoints.assignApplication, { reviewer }, { params: { id } })

/** The status an API call answers with when it fails, or undefined if it succeeds. */
const failure = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (error: ApiError) => error.status,
  )

/** The application's entity, as its client's dashboard shows it. */
const entityOf = (id: string) => read().entities.find((entity) => entity.id === id)

/** Andrew sends Mu Trading to compliance, as in Journey 1. */
async function submitMu() {
  vi.useFakeTimers({ toFake: ['Date'] })
  await signInAs(DEMO_EMAIL.andrew)
  await finishMuSections()
  await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })
  await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })
}

describe('GET /compliance/queue', () => {
  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await getQueue().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(403)
  })

  it('lists the open cases as the spec seeds them, oldest first, with their risk and reviewer', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const open = queue
      .filter((item) => !item.decidedAt)
      .map((item) => [item.entityName, item.status, item.risk, item.reviewer])
    expect(open).toEqual([
      ['Lambda Pay', 'More information needed', 'Low', 'Nadia Karim'],
      ['Kappa Logistics', 'In review', 'Medium', 'Nadia Karim'],
      ['Rho Analytics', 'In review', 'Low', 'Owen Price'],
      ['Sigma Remit', 'Submitted', 'High', undefined],
      ['Omicron Freight', 'Submitted', 'Low', undefined],
    ])
  })

  it('marks Rho’s resubmission with the one field it changed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const rho = (await getQueue()).find((item) => item.entityName === 'Rho Analytics')

    // Assert
    expect(rho).toMatchObject({ reference: 'APP-2026-0438', resubmittedAt: '2026-12-14T16:20:00Z', changedFields: 1 })
  })

  it('includes 15 applications decided in the last 30 days, and never a draft', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const monthAgo = Date.parse('2026-11-15T12:00:00Z')
    expect(queue.filter((item) => item.decidedAt && Date.parse(item.decidedAt) >= monthAgo)).toHaveLength(15)
    expect(queue.map((item) => item.status)).not.toContain('Draft')
  })
})

describe('a newly submitted application', () => {
  afterEach(() => vi.useRealTimers())

  it('joins the queue as soon as its client submits it, unassigned', async () => {
    // Arrange
    await submitMu()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const mu = queue.find((item) => item.id === MU)
    expect(mu?.status).toBe('Submitted')
    expect(mu?.reviewer).toBeUndefined()
  })
})

describe('GET /compliance/reviewers', () => {
  it('lists the compliance team with their roles', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const reviewers = await apiClient.get(endpoints.complianceReviewers)

    // Assert
    expect(reviewers).toEqual([
      { name: 'Nadia Karim', title: 'Compliance lead' },
      { name: 'Owen Price', title: 'Compliance analyst' },
    ])
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(apiClient.get(endpoints.complianceReviewers))

    // Assert
    expect(status).toBe(403)
  })
})

describe('POST /compliance/applications/:id/claim', () => {
  afterEach(() => vi.useRealTimers())

  it('puts an unassigned case in review with whoever claims it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const item = await claim('omicron')

    // Assert
    expect(item).toMatchObject({ entityName: 'Omicron Freight', status: 'In review', reviewer: 'Owen Price' })
  })

  it('moves the client’s side too: their entity is In review', async () => {
    // Arrange
    await submitMu()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim(MU)

    // Assert
    expect(entityOf(MU)?.status).toBe('In review')
  })

  it('refuses a case someone has already claimed with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim('rho'))

    // Assert
    expect(status).toBe(409)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim(NU))

    // Assert
    expect(status).toBe(409)
  })

  it('answers 404 for an application compliance can’t see', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim(MU))

    // Assert
    expect(status).toBe(404)
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(claim('omicron'))

    // Assert
    expect(status).toBe(403)
  })
})

describe('POST /compliance/applications/:id/assign', () => {
  it('lets a lead give an unassigned case to a reviewer: in review with them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', 'Owen Price')

    // Assert
    expect(item).toMatchObject({ entityName: 'Sigma Remit', status: 'In review', reviewer: 'Owen Price' })
  })

  it('records who gave the case to its reviewer, and when', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', 'Owen Price')

    // Assert
    expect(item.assignment?.by).toBe('Nadia Karim')
    expect(item.assignment?.at).toBeDefined()
  })

  it('refuses an analyst with 403: only leads assign', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(assign('sigma', 'Owen Price'))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses someone not on the compliance team with 422', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign('sigma', 'Andrew Mensah'))

    // Assert
    expect(status).toBe(422)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign(NU, 'Owen Price'))

    // Assert
    expect(status).toBe(409)
  })
})

const getCase = (id: string) => apiClient.get(endpoints.complianceCase, undefined, { id })

const check = (id: string, checks: FieldCheck[]) =>
  apiClient.send(endpoints.checkFields, { checks }, { params: { id } })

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

const resolveHit = (id: string, body: ResolveHitRequest) =>
  apiClient.send(endpoints.resolveHit, body, { params: { id } })

const overrideRisk = (id: string, body: OverrideRiskRequest) =>
  apiClient.send(endpoints.overrideRisk, body, { params: { id } })

const FALSE_POSITIVE: ResolveHitRequest = {
  verdict: 'False positive',
  note: 'Different date of birth (1961) and nationality. Not our applicant.',
}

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

const requestInfo = (id: string, body: SendInfoRequest) =>
  apiClient.send(endpoints.requestInfo, body, { params: { id } })

describe('POST /compliance/applications/:id/info-requests', () => {
  const NOTE: SendInfoRequest = { note: 'Thanks, Andrew. Two small things before we can finish.' }

  it('sends the flagged fields to the client as one request, and the case waits on them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await requestInfo(KAPPA, NOTE)

    // Assert
    expect(kappa.item).toMatchObject({ status: 'More information needed', openRequests: 2 })
  })

  it('shows the client the requests, the note and the sections to fix straight away', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await requestInfo(KAPPA, NOTE)

    // Act
    await signInAs(DEMO_EMAIL.andrew)
    const kappa = await apiClient.get(endpoints.application, undefined, { id: KAPPA })

    // Assert
    expect(kappa).toMatchObject({ status: 'More information needed', infoNote: NOTE.note })
    expect(kappa.requests.map((request) => request.section)).toEqual(['Company details', 'Documents'])
    expect(
      kappa.sections.filter((section) => section.status === 'Action required').map((section) => section.name),
    ).toEqual(['Company details', 'Documents'])
  })

  it('refuses a reviewer who doesn’t hold the case with 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(requestInfo(KAPPA, NOTE))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses a second request while the client has the first with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await requestInfo(KAPPA, NOTE)

    // Act
    const status = await failure(requestInfo(KAPPA, NOTE))

    // Assert
    expect(status).toBe(409)
  })

  it('refuses a request with nothing flagged with 422', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(requestInfo('rho', { note: '' }))

    // Assert
    expect(status).toBe(422)
  })
})

describe('a resubmitted application', () => {
  /** Andrew answers Lambda Pay's requests with a new proof of address, and sends it back. */
  async function resubmitLambdaThroughApi() {
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()
    await apiClient.send(endpoints.resubmitApplication, undefined, { params: { id: LAMBDA } })
  }

  it('shows its reviewer the fields the client changed, beside what they last saw', async () => {
    // Arrange
    await resubmitLambdaThroughApi()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const lambda = await apiClient.get(endpoints.complianceCase, undefined, { id: LAMBDA })

    // Assert
    expect(lambda.changes).toContainEqual({ section: 'Documents', field: 'proofOfAddress' })
    expect(lambda.previous?.documents.proofOfAddress?.name).not.toBe('new-utility-bill.pdf')
    expect(lambda.application.documents.proofOfAddress?.name).toBe('new-utility-bill.pdf')
  })

  it('shows Rho’s monthly volume as changed, with the value Owen last saw', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const rho = await apiClient.get(endpoints.complianceCase, undefined, { id: 'rho' })

    // Assert
    expect(rho.changes).toEqual([{ section: 'Business profile', field: 'monthlyVolume' }])
    expect(rho.previous?.businessProfile.monthlyVolume).toBe('100k–500k')
    expect(rho.application.businessProfile.monthlyVolume).toBe('500k–2m')
  })

  it('is no longer a resubmission once its reviewer sends it back again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    const flag: FieldCheck = {
      section: 'Business profile',
      field: 'monthlyVolume',
      verdict: 'Flagged',
      message: 'Why?',
    }
    await apiClient.send(endpoints.checkFields, { checks: [flag] }, { params: { id: 'rho' } })

    // Act
    const rho = await requestInfo('rho', { note: '' })

    // Assert
    expect(rho.item.resubmittedAt).toBeUndefined()
    expect(rho.changes).toEqual([])
  })

  it('lists it in the queue as resubmitted, with how many fields changed', async () => {
    // Arrange
    await resubmitLambdaThroughApi()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const lambda = (await getQueue()).find((item) => item.entityName === 'Lambda Pay')

    // Assert
    expect(lambda?.status).toBe('In review')
    expect(lambda?.resubmittedAt).toBeDefined()
    expect(lambda?.changedFields).toBeGreaterThan(0)
  })

  it('takes back the reviewer’s check on a changed field, so it is reviewed again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const verifyProof: FieldCheck = { section: 'Documents', field: 'proofOfAddress', verdict: 'Verified' }
    await apiClient.send(endpoints.checkFields, { checks: [verifyProof] }, { params: { id: LAMBDA } })
    await resubmitLambdaThroughApi()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const lambda = await apiClient.get(endpoints.complianceCase, undefined, { id: LAMBDA })

    // Assert
    expect(lambda.checks).not.toContainEqual(verifyProof)
  })
})

const reject = (id: string, body: RejectRequest) =>
  apiClient.send(endpoints.rejectApplication, body, { params: { id } })

describe('POST /compliance/applications/:id/approve', () => {
  it('approves a case with nothing left, on both sides', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    const kappa = await approve(KAPPA)

    // Assert
    expect(kappa.item.status).toBe('Approved')
    expect(read().applications.find((application) => application.id === KAPPA)?.status).toBe('Approved')
    expect(entityOf(KAPPA)?.status).toBe('Approved')
  })

  it('refuses with 422 while a section is unverified or a hit open', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(approve(KAPPA))

    // Assert
    expect(status).toBe(422)
  })

  it('refuses with 403 someone else’s case', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    await signInAs(DEMO_EMAIL.owen)
    const status = await failure(approve(KAPPA))

    // Assert
    expect(status).toBe(403)
  })

  it('holds a High risk case at 1 of 2 until a lead who didn’t give the first approves it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await claim('sigma')
    await finishReview('sigma')

    // Act
    const first = await approve('sigma', 'Licence and volumes verified.')
    const again = await failure(approve('sigma'))
    await signInAs(DEMO_EMAIL.nadia)
    const second = await approve('sigma', 'Agree with Owen.')

    // Assert
    expect(first.item.status).toBe('In review')
    expect(first.approvals).toMatchObject([{ by: 'Owen Price', note: 'Licence and volumes verified.' }])
    expect(again).toBe(403)
    expect(second.item).toMatchObject({ status: 'Approved', risk: 'High' })
  })

  it('lets an analyst give the second approval when a lead gave the first: one of the two is a lead', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await claim('sigma')
    await finishReview('sigma')
    await approve('sigma', 'Licence and volumes verified.')

    // Act
    await signInAs(DEMO_EMAIL.owen)
    const second = await approve('sigma', 'Agree with Nadia.')

    // Assert
    expect(second.item).toMatchObject({ status: 'Approved', risk: 'High' })
  })
})

describe('a first approval and a send-back', () => {
  it('forgets the first approval when the case goes back to the client: the next round starts again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await claim('sigma')
    await finishReview('sigma')
    await approve('sigma')
    await check('sigma', [
      { section: 'Company details', field: 'website', verdict: 'Flagged', message: 'Check the address.' },
    ])

    // Act
    const sigma = await requestInfo('sigma', { note: '' })

    // Assert
    expect(sigma.approvals).toEqual([])
  })
})

describe('POST /compliance/applications/:id/reject', () => {
  const SOURCE_OF_FUNDS: RejectRequest = {
    reason: 'Source of funds',
    message: 'We couldn’t verify the source of funds for the volumes you expect.',
    note: 'Bank statement doesn’t support £100k–500k a month.',
  }

  it('rejects for good: the client sees the explanation word for word', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await reject(KAPPA, SOURCE_OF_FUNDS)
    await signInAs(DEMO_EMAIL.andrew)
    const kappa = await apiClient.get(endpoints.application, undefined, { id: KAPPA })

    // Assert
    expect(kappa).toMatchObject({ status: 'Rejected', rejectionReason: SOURCE_OF_FUNDS.message })
    expect(entityOf(KAPPA)?.status).toBe('Rejected')
  })

  it('refuses with 403 someone else’s case, and with 409 a decided one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const notYours = await failure(reject(KAPPA, SOURCE_OF_FUNDS))
    const decided = await failure(reject('kestrel', SOURCE_OF_FUNDS))

    // Assert
    expect([notYours, decided]).toEqual([403, 409])
  })
})

describe('going live', () => {
  const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })

  /** Nadia approves Kappa at 10:12, and Andrew signs back in. */
  async function approveKappa() {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-15T10:12:00Z'))
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)
    await approve(KAPPA)
    await signInAs(DEMO_EMAIL.andrew)
  }

  afterEach(() => vi.useRealTimers())

  it('shows the client Approved, with no accounts yet, until five seconds have passed', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:04Z'))

    // Act
    const entities = await apiClient.get(endpoints.entities)
    const accounts = await accountsOf(KAPPA)

    // Assert
    expect(entities.find((entity) => entity.id === KAPPA)?.status).toBe('Approved')
    expect(accounts).toEqual([])
  })

  it('then makes it Active, with the client as its Administrator and three empty GBP accounts', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:05Z'))

    // Act
    const entities = await apiClient.get(endpoints.entities)
    const accounts = await accountsOf(KAPPA)

    // Assert
    expect(entities.find((entity) => entity.id === KAPPA)).toMatchObject({
      status: 'Active',
      role: 'Administrator',
    })
    expect(accounts.map(({ name, iban, balances }) => [name, iban, balances])).toEqual([
      ['Operating', expect.stringMatching(/^GB\d\d LDGR 4012 3456 79\d\d \d\d$/), [{ currency: 'GBP', amount: 0 }]],
      ['Payroll', expect.stringMatching(/^GB\d\d LDGR/), [{ currency: 'GBP', amount: 0 }]],
      ['Client funds', expect.stringMatching(/^GB\d\d LDGR/), [{ currency: 'GBP', amount: 0 }]],
    ])
  })

  it('answers 404 for an entity the user can’t see', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const status = await failure(accountsOf(KAPPA))

    // Assert
    expect(status).toBe(404)
  })
})

const addNote = (id: string, text: string) => apiClient.send(endpoints.addNote, { text }, { params: { id } })

/** The newest entry in the case's own log, as staff see it. */
async function latestEntry(id: string) {
  await signInAs(DEMO_EMAIL.nadia)
  const [entry] = (await getCase(id)).audit

  return entry
}

describe('the audit log', () => {
  it('records a claim, by whom, at the top of the case’s log', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim('omicron')

    // Assert
    expect(await latestEntry('omicron')).toMatchObject({
      action: 'Claimed',
      by: 'Nadia Karim',
      entityName: 'Omicron Freight',
      detail: 'Moved to In review',
    })
  })

  it('records an assignment, by the lead, to the reviewer', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await assign('omicron', 'Owen Price')

    // Assert
    expect(await latestEntry('omicron')).toMatchObject({
      action: 'Assigned',
      by: 'Nadia Karim',
      detail: 'To Owen Price',
    })
  })

  it('records the fields a reviewer checks', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await check(KAPPA, [{ section: 'Company details', field: 'website', verdict: 'Verified' }])

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Field verified',
      detail: 'Company details · Website',
      summary: 'Verified Website',
    })
  })

  it('records a resolved hit with its note', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await resolveHit(`${KAPPA}-pep`, FALSE_POSITIVE)

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Hit resolved',
      detail: `PEP · false positive · “${FALSE_POSITIVE.note}”`,
    })
  })

  it('records a lead’s rating with the one it replaced and why', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const { risk } = await getCase(KAPPA)

    // Act
    await overrideRisk(KAPPA, { rating: 'High', reason: 'New director, no history.' })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Risk overridden',
      detail: `${risk.override?.rating ?? risk.automatic} to High · “New director, no history.”`,
    })
  })

  it('records a request for more information, naming what it asks for', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await requestInfo(KAPPA, { note: '' })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Information requested',
      detail: '2 items · registered address, proof of address',
    })
  })

  it('records an approval with its decision note', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    await approve(KAPPA, 'Address confirmed by the client.')

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Approved',
      summary: 'Approved the application',
      detail: expect.stringMatching(/ · “Address confirmed by the client\.”$/),
    })
  })

  it('records a rejection with its reason and internal note, which the client never sees', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await reject(KAPPA, {
      reason: 'Source of funds',
      message: 'We can’t offer you an account.',
      note: 'Funds unclear.',
    })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Rejected',
      detail: 'Source of funds · “Funds unclear.”',
    })
  })

  it('records a client’s submission, by the client', async () => {
    // Arrange: Andrew finishes Mu Trading's sections.
    vi.useFakeTimers({ toFake: ['Date'] })
    await signInAs(DEMO_EMAIL.andrew)
    await finishMuSections()
    await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })

    // Act
    await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })

    // Assert
    expect(await latestEntry(MU)).toMatchObject({
      action: 'Submitted',
      by: 'Andrew Mensah',
      detail: '7 of 7 sections',
    })
  })

  it('records a client’s resubmission, naming what changed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()

    // Act
    await apiClient.send(endpoints.resubmitApplication, undefined, { params: { id: LAMBDA } })

    // Assert
    expect(await latestEntry(LAMBDA)).toMatchObject({
      action: 'Client resubmitted',
      by: 'Andrew Mensah',
      detail: expect.stringMatching(/^1 field changed · Documents · Proof of address/),
    })
  })

  it('starts with each seeded case’s history, newest first (canvas CmpWorkspace, Notes and audit)', async () => {
    // Arrange
    const CANVAS_ROWS = [
      'Flagged Registered address',
      'Verified Legal name, Company number, Incorporated, Trading name',
      'Claimed the application',
      'Submitted the application',
    ]
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const { audit } = await getCase(KAPPA)

    // Assert
    const shown = audit.map((entry) => entry.summary).filter((summary) => CANVAS_ROWS.includes(summary))
    expect(shown).toEqual(CANVAS_ROWS)
  })
})

describe('GET /compliance/audit', () => {
  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(apiClient.get(endpoints.complianceAudit))

    // Assert
    expect(status).toBe(403)
  })

  it('lists every case’s entries together, newest first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await claim('omicron')

    // Act
    const audit = await apiClient.get(endpoints.complianceAudit)

    // Assert
    expect(audit[0]).toMatchObject({ action: 'Claimed', entityName: 'Omicron Freight' })
    expect(new Set(audit.map((entry) => entry.applicationId)).size).toBeGreaterThan(10)
    expect(audit.map((entry) => entry.at)).toEqual(
      audit
        .map((entry) => entry.at)
        .sort()
        .reverse(),
    )
  })
})

describe('POST /compliance/applications/:id/notes', () => {
  it('adds an internal note, by whoever writes it, after the case’s earlier ones', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const kappa = await addNote(KAPPA, 'Spoke to the director: the move was in October.')

    // Assert
    expect(kappa.notes.map((note) => [note.by, note.text])).toEqual([
      ['Owen Price', expect.stringMatching(/^Address on the utility bill/)],
      ['Nadia Karim', expect.stringMatching(/^Agreed\./)],
      ['Owen Price', 'Spoke to the director: the move was in October.'],
    ])
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(addNote(KAPPA, 'Hello'))

    // Assert
    expect(status).toBe(403)
  })

  it('never reaches the client’s application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await addNote(LAMBDA, 'Internal only.')
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const lambda = await apiClient.get(endpoints.application, undefined, { id: LAMBDA })

    // Assert
    expect(JSON.stringify(lambda)).not.toContain('Internal only.')
  })
})
