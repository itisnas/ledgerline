import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type FieldCheck, type SendInfoRequest } from '@/contract'
import { KAPPA, LAMBDA } from '@/server/seeds/entity-ids'
import { answerLambdasRequests } from '@/test/answer-lambda'
import { approve, check, claim, failure, getQueue, requestInfo } from '@/test/compliance-calls'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

describe('POST /compliance/applications/:id/info-requests', () => {
  const NOTE: SendInfoRequest = { note: 'Thanks, Andrew. Two small things before we can finish.' }

  it('sends the flagged fields to the client as one request, and the case waits on them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const kappa = await requestInfo(KAPPA, NOTE)

    // Assert
    expect(kappa.item).toMatchObject({ status: 'more_information_needed', openRequests: 2 })
  })

  it('shows the client the requests, the note and the sections to fix straight away', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await requestInfo(KAPPA, NOTE)

    // Act
    await signInAs(DEMO_EMAIL.andrew)
    const kappa = await apiClient.get(endpoints.application, undefined, { id: KAPPA })

    // Assert
    expect(kappa).toMatchObject({ status: 'more_information_needed', infoNote: NOTE.note })
    expect(kappa.requests.map((request) => request.section)).toEqual(['company_details', 'documents'])
    expect(
      kappa.sections.filter((section) => section.status === 'action_required').map((section) => section.name),
    ).toEqual(['company_details', 'documents'])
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
    expect(lambda.changes).toContainEqual({ section: 'documents', field: 'proofOfAddress' })
    expect(lambda.previous?.documents.proofOfAddress?.name).not.toBe('new-utility-bill.pdf')
    expect(lambda.application.documents.proofOfAddress?.name).toBe('new-utility-bill.pdf')
  })

  it('shows Rho’s monthly volume as changed, with the value Owen last saw', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const rho = await apiClient.get(endpoints.complianceCase, undefined, { id: 'rho' })

    // Assert
    expect(rho.changes).toEqual([{ section: 'business_profile', field: 'monthlyVolume' }])
    expect(rho.previous?.businessProfile.monthlyVolume).toBe('100k_to_500k')
    expect(rho.application.businessProfile.monthlyVolume).toBe('500k_to_2m')
  })

  it('is no longer a resubmission once its reviewer sends it back again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    const flag: FieldCheck = {
      section: 'business_profile',
      field: 'monthlyVolume',
      verdict: 'flagged',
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
    expect(lambda?.status).toBe('in_review')
    expect(lambda?.resubmittedAt).toBeDefined()
    expect(lambda?.changedFields).toBeGreaterThan(0)
  })

  it('takes back the reviewer’s check on a changed field, so it is reviewed again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const verifyProof: FieldCheck = { section: 'documents', field: 'proofOfAddress', verdict: 'verified' }
    await apiClient.send(endpoints.checkFields, { checks: [verifyProof] }, { params: { id: LAMBDA } })
    await resubmitLambdaThroughApi()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const lambda = await apiClient.get(endpoints.complianceCase, undefined, { id: LAMBDA })

    // Assert
    expect(lambda.checks).not.toContainEqual(verifyProof)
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
      { section: 'company_details', field: 'website', verdict: 'flagged', message: 'Check the address.' },
    ])

    // Act
    const sigma = await requestInfo('sigma', { note: '' })

    // Assert
    expect(sigma.approvals).toEqual([])
  })
})
