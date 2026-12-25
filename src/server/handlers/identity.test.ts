import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, MAX_UPLOAD_BYTES, type Application, type IdentityAnswers } from '@/contract'
import { signInAs } from '@/test/session'
import { reset } from '../store/db'
import { handlers } from './index'
import { KAPPA, MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => {
  reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
})

afterEach(() => vi.useRealTimers())

const LICENCE: IdentityAnswers = {
  document: 'Driving licence',
  front: { name: 'licence-front.jpg', size: 1_887_437 },
  back: { name: 'licence-back.jpg', size: 1_610_612 },
  selfieAt: '2026-12-15T09:59:00Z',
}

const saveIdentity = (answers: IdentityAnswers, id = MU) =>
  apiClient.send(endpoints.saveIdentity, answers, { params: { id } })
const submitIdentity = (id = MU) => apiClient.send(endpoints.submitIdentity, undefined, { params: { id } })
const getMu = () => apiClient.get(endpoints.application, undefined, { id: MU })
const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (e: ApiError) => e,
  )

const identityStatus = (application: Application) =>
  application.sections.find((section) => section.name === 'Verify your identity')?.status
const yourCard = (application: Application) => application.people.find((person) => person.isYou)

describe('PUT /applications/:id/sections/identity', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await failureOf(saveIdentity(LICENCE))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('saves the document and selfie, and the section is in progress until it is submitted', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveIdentity(LICENCE)

    // Assert
    expect(saved.identity).toEqual({ ...LICENCE, check: 'Not submitted', checkChangedAt: '2026-12-14T08:30:00Z' })
    expect(identityStatus(saved)).toBe('In progress')
  })

  it('a passport has no back, so a back sent with one isn’t kept', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveIdentity({ ...LICENCE, document: 'Passport' })

    // Assert
    expect(saved.identity.back).toBeUndefined()
  })

  it('takes JPG, PNG or PDF files up to 10 MB, and names the file that isn’t', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const wrongType = await failureOf(saveIdentity({ ...LICENCE, front: { name: 'licence.heic', size: 1000 } }))
    const tooBig = await failureOf(
      saveIdentity({ ...LICENCE, back: { name: 'licence-back.png', size: MAX_UPLOAD_BYTES + 1 } }),
    )

    // Assert
    expect([wrongType?.status, wrongType?.problem?.errors]).toEqual([422, { front: 'Upload a JPG, PNG or PDF' }])
    expect([tooBig?.status, tooBig?.problem?.errors]).toEqual([422, { back: 'Upload a file of 10 MB or less' }])
  })

  it('can’t be changed once the check is submitted', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveIdentity(LICENCE)
    await submitIdentity()

    // Act
    const error = await failureOf(saveIdentity({ ...LICENCE, document: 'Passport' }))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([409, 'Your identity check is already under way'])
  })

  it('can’t change an application that is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(saveIdentity(LICENCE, KAPPA))

    // Assert
    expect(error?.status).toBe(409)
  })
})

describe('POST /applications/:id/identity', () => {
  it('names what is still missing', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act: Mu Trading has only the front of the licence so far.
    const error = await failureOf(submitIdentity())

    // Assert
    expect([error?.status, error?.problem?.errors]).toEqual([
      422,
      { back: 'Upload the back of your licence', selfieAt: 'Take your selfie' },
    ])
  })

  it('submits the check, and it is verified 15 seconds later: the section is complete and your People card says so', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveIdentity(LICENCE)

    // Act
    const submitted = await submitIdentity()
    vi.setSystemTime(new Date('2026-12-15T10:00:14Z'))
    const before = await getMu()
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const after = await getMu()

    // Assert
    expect(submitted.identity).toMatchObject({ check: 'Submitted', checkChangedAt: '2026-12-15T10:00:00.000Z' })
    expect([before.identity.check, identityStatus(before), yourCard(before)?.idCheck]).toEqual([
      'Submitted',
      'In progress',
      'In progress',
    ])
    expect(after.identity).toMatchObject({ check: 'Verified', checkChangedAt: '2026-12-15T10:00:15.000Z' })
    expect([identityStatus(after), yourCard(after)?.idCheck]).toEqual(['Complete', 'Verified'])
  })

  it('a passed check records its liveness score and when your ID document expires, and your People card shows them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveIdentity(LICENCE)
    await submitIdentity()
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    const passed = await getMu()

    // Assert
    expect(passed.identity).toMatchObject({ liveness: 0.97, documentExpiresOn: '2031-03-14' })
    expect(yourCard(passed)).toMatchObject({ liveness: 0.97, documentExpiresOn: '2031-03-14' })
  })

  it('Andrew’s check on Kappa passed with liveness 0.97, his passport expiring 14/03/2031, as on the canvas (CmpPeople)', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const kappa = await apiClient.get(endpoints.application, undefined, { id: KAPPA })

    // Assert
    expect(yourCard(kappa)).toMatchObject({ idCheck: 'Verified', liveness: 0.97, documentExpiresOn: '2031-03-14' })
  })

  it('with ID checks set to fail in Demo controls, the check fails and says why; it can be submitted again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    await saveIdentity(LICENCE)
    await submitIdentity()
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    const failed = await getMu()
    const resubmitted = await submitIdentity()

    // Assert
    expect(failed.identity).toMatchObject({ check: 'Failed', checkProblem: 'Photo didn’t match the ID' })
    expect([identityStatus(failed), yourCard(failed)?.idCheck]).toEqual(['In progress', 'Failed'])
    expect(failed.identity).toMatchObject({ liveness: 0.41 })
    expect(resubmitted.identity.check).toBe('Submitted')
    expect([resubmitted.identity.checkProblem, resubmitted.identity.liveness]).toEqual([undefined, undefined])
  })

  it('can’t be submitted while it is under way, or once it is verified', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveIdentity(LICENCE)
    await submitIdentity()

    // Act
    const underWay = await failureOf(submitIdentity())
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const verified = await failureOf(submitIdentity())

    // Assert
    expect([underWay?.status, underWay?.problem?.title]).toEqual([409, 'Your identity check is already under way'])
    expect([verified?.status, verified?.problem?.title]).toEqual([409, 'Your identity is already verified'])
  })
})

describe('Verify your identity, as seeded', () => {
  it('Mu Trading’s matches the canvas: his licence chosen, the front uploaded, so his People card is in progress', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getMu()

    // Assert
    expect(mu.identity).toEqual({
      document: 'Driving licence',
      front: { name: 'licence-front.jpg', size: 1_887_437 },
      check: 'Not submitted',
      checkChangedAt: '2026-12-14T08:30:00Z',
    })
    expect([identityStatus(mu), yourCard(mu)?.idCheck]).toEqual(['In progress', 'In progress'])
  })

  it('every application’s section status is the one its check gives', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const applications = await apiClient.get(endpoints.applications)

    // Assert
    for (const application of applications) {
      const expected = application.identity.check === 'Verified' ? 'Complete' : 'In progress'
      expect([application.id, identityStatus(application)]).toEqual([application.id, expected])
    }
  })
})
