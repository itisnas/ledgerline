import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { reset } from '../store/db'
import { handlers } from './index'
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
