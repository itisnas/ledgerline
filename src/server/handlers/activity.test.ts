import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { reset } from '../store/db'
import { handlers } from './index'
import { KAPPA, LAMBDA } from '../seeds/entity-ids'
import { answerLambdasRequests } from '@/test/answer-lambda'
import { submitMu } from '@/test/finish-mu'
import { finishReview } from '@/test/finish-review'
import { signInAs } from '@/test/session'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

const getActivity = () => apiClient.get(endpoints.activity)

describe('GET /activity', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await getActivity().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(401)
  })

  it('gives the 8 newest events across entities, newest first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const events = await getActivity()

    // Assert
    expect(events).toHaveLength(8)
    expect(events[0]).toMatchObject({
      entityName: 'Acme Corp',
      message: 'Payment PAY-10477 failed · Beneficiary account closed',
    })
    expect(events.map((e) => e.at)).toEqual(
      events
        .map((e) => e.at)
        .toSorted()
        .toReversed(),
    )
  })
})

describe('what happens to an application', () => {
  const kappa = { params: { id: KAPPA } }

  // Frozen, so each line's time is exact.
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:12:00Z') }))
  afterEach(() => vi.useRealTimers())

  /** Nadia approves Kappa Logistics at 10:12, and Andrew signs back in. */
  async function approveKappa() {
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)
    await apiClient.send(endpoints.approveApplication, { note: 'All checked.' }, kappa)
    await signInAs(DEMO_EMAIL.andrew)
  }

  it('starts Andrew’s activity with the application he just submitted', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const [seeded] = await getActivity()
    await submitMu()

    // Act
    const [newest, next] = await getActivity()

    // Assert
    expect(newest).toMatchObject({
      entityName: 'Mu Trading',
      message: 'Mu Trading was submitted to compliance',
      at: new Date().toISOString(),
      tone: 'info',
    })
    expect(next).toEqual(seeded)
  })

  it('adds one line when he resubmits', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const [seeded] = await getActivity()
    await answerLambdasRequests()
    await apiClient.send(endpoints.resubmitApplication, undefined, { params: { id: LAMBDA } })

    // Act
    const [newest, next] = await getActivity()

    // Assert
    expect(newest.message).toBe('Lambda Pay was resubmitted to compliance')
    expect(next).toEqual(seeded)
  })

  it('says how many things compliance asks for, and not what its reviewer wrote', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await apiClient.send(endpoints.requestInfo, { note: 'Two small things.' }, kappa)
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const [newest] = await getActivity()

    // Assert
    expect(newest).toEqual({
      id: expect.any(String),
      entityName: 'Kappa Logistics',
      message: 'Compliance asked Kappa Logistics for 2 more items',
      at: '2026-12-15T10:12:00.000Z',
      tone: 'warning',
    })
  })

  it('says an application was rejected, never why', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const rejection = {
      reason: 'Source of funds',
      message: 'We couldn’t verify it.',
      note: 'Volumes look off.',
    } as const
    await apiClient.send(endpoints.rejectApplication, rejection, kappa)
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const [newest] = await getActivity()

    // Assert
    expect(newest).toMatchObject({ message: 'Compliance rejected Kappa Logistics', tone: 'danger' })
  })

  it('says an application was approved, and nothing about going live until it does', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:04Z'))

    // Act
    const [newest] = await getActivity()

    // Assert
    expect(newest).toMatchObject({ message: 'Compliance approved Kappa Logistics', tone: 'done' })
  })

  it('then says it is live, once, at the time its accounts opened', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:09Z'))
    await getActivity()

    // Act
    const [newest, next] = await getActivity()

    // Assert
    expect(newest).toMatchObject({
      message: 'Kappa Logistics is live',
      at: '2026-12-15T10:12:05.000Z',
      tone: 'done',
    })
    expect(next.message).toBe('Compliance approved Kappa Logistics')
  })
})
