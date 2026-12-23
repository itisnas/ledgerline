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

const failure = (request: Promise<unknown>) =>
  request.then(
    () => undefined,
    (e: ApiError) => e,
  )

describe('Demo controls: switch between the client app and the Compliance console', () => {
  it('switching to the Compliance console signs the presenter in as Nadia', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const switched = await apiClient.send(endpoints.switchDemoMode, { mode: 'compliance' })

    // Assert
    expect(switched.name).toBe('Nadia Karim')
    expect((await apiClient.get(endpoints.me)).name).toBe('Nadia Karim')
  })

  it('switching to the client app signs the presenter in as Andrew', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const switched = await apiClient.send(endpoints.switchDemoMode, { mode: 'client' })

    // Assert
    expect(switched.name).toBe('Andrew Mensah')
    expect((await apiClient.get(endpoints.me)).kind).toBe('client')
  })

  it('signed out, there is nobody to switch, so it signs nobody in', async () => {
    // Act
    const error = await failure(apiClient.send(endpoints.switchDemoMode, { mode: 'compliance' }))

    // Assert
    expect(error?.status).toBe(401)
    expect((await failure(apiClient.get(endpoints.me)))?.status).toBe(401)
  })
})
