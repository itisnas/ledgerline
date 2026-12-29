import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { BETA, DELTA, EPSILON, GAMMA, MU } from '@/server/seeds/entity-ids'
import { ANDREW_ID } from '@/server/seeds/user-ids'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('sub-account requests', () => {
  const requests = () => apiClient.get(endpoints.subAccountRequests)
  const request = (id: string, name = 'Beta Treasury') =>
    apiClient.send(endpoints.requestSubAccount, { name, purpose: 'Treasury', currency: 'EUR' }, { params: { id } })
  const failureOf = (sent: Promise<unknown>) =>
    sent.then(
      () => undefined,
      (e: ApiError) => e,
    )

  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('records an Administrator’s request as Pending under its parent, after the ones before it', async () => {
    // Act
    const sent = await request(BETA)
    const waiting = await requests()

    // Assert
    expect(sent).toMatchObject({
      entityId: BETA,
      name: 'Beta Treasury',
      purpose: 'Treasury',
      currency: 'EUR',
      status: 'Pending',
      requestedBy: { id: ANDREW_ID, name: 'Andrew Mensah' },
    })
    expect(waiting.map(({ name }) => name)).toEqual(['Acme Europe', 'Beta Payroll', 'Beta Treasury'])
  })

  it('names who asked without their email or phone', async () => {
    // Arrange
    await request(BETA)

    // Act: as it was sent, before the app's client drops what the contract doesn't name.
    const body = await (await sendRaw('GET', endpoints.subAccountRequests.path)).text()

    // Assert
    expect(body).toContain('Beta Treasury')
    expect(body).not.toContain(DEMO_EMAIL.andrew)
  })

  it('opens nothing until compliance decides', async () => {
    // Arrange
    const before = await apiClient.get(endpoints.entities)

    // Act
    await request(BETA)

    // Assert
    expect(await apiClient.get(endpoints.entities)).toEqual(before)
  })

  it('shows a user only the requests of their own entities', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const waiting = await requests()

    // Assert
    expect(waiting).toEqual([])
  })

  it.each([
    ['a role that can’t ask', EPSILON, 'Your role (Viewer) can’t request sub-accounts.'],
    ['an inactive entity', DELTA, 'This entity is no longer active.'],
    ['an application that isn’t live yet', MU, 'Available once Mu Trading is live'],
  ])('refuses %s with 403, saying why', async (_who, id, reason) => {
    // Act
    const error = await failureOf(request(id))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([403, reason])
  })

  it('refuses a sub-account as the parent with 422: they are one level deep', async () => {
    // Act
    const error = await failureOf(request(GAMMA))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([422, 'A sub-account can’t have sub-accounts of its own'])
  })

  it('asks for a name', async () => {
    // Act
    const error = await failureOf(request(BETA, '  '))

    // Assert
    expect(error?.status).toBe(400)
  })
})
