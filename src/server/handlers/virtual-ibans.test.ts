import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, DELTA, EPSILON, MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('virtual IBAN requests', () => {
  const requestsOf = (id: string) => apiClient.get(endpoints.virtualIbanRequests, undefined, { id })
  const request = (id: string, name = 'Payroll') =>
    apiClient.send(
      endpoints.requestVirtualIban,
      { name, purpose: 'Paying staff salaries', currency: 'GBP' },
      { params: { id } },
    )
  const failureOf = (sent: Promise<unknown>) =>
    sent.then(
      () => undefined,
      (e: ApiError) => e,
    )

  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('records an Administrator’s request as Pending, after the ones before it', async () => {
    // Act
    const sent = await request(ACME)
    const requests = await requestsOf(ACME)

    // Assert
    expect(sent).toMatchObject({
      name: 'Payroll',
      purpose: 'Paying staff salaries',
      currency: 'GBP',
      status: 'Pending',
    })
    expect(requests.map((pending) => pending.name)).toEqual(['Treasury', 'Payroll'])
  })

  it('refuses a role that can’t request one with 403, saying why', async () => {
    // Act
    const error = await failureOf(request(EPSILON))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([403, 'Your role (Viewer) can’t request virtual IBANs.'])
  })

  it('refuses an inactive entity with 403', async () => {
    // Act
    const error = await failureOf(request(DELTA))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([403, 'This entity is no longer active.'])
  })

  it('refuses an application that isn’t live yet with 403 (spec: preview mode)', async () => {
    // Act
    const error = await failureOf(request(MU))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([403, 'Available once Mu Trading is live'])
  })

  it('follows the role Demo controls picks', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'Approver' } })

    // Act
    const error = await failureOf(request(ACME))

    // Assert
    expect(error?.status).toBe(403)
  })

  it('asks for a name', async () => {
    // Act
    const error = await failureOf(request(ACME, '  '))

    // Assert
    expect(error?.status).toBe(400)
  })
})
