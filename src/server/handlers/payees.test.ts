import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, BETA, DELTA, EPSILON, MU } from '@/server/seeds/entity-ids'
import { NORTHWIND, STRAITS } from '@/server/seeds/payees'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

describe('an entity’s payees (canvas Payees)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('answers with a payee’s masked account and what its payments say, never the whole account', async () => {
    // Act
    const { items } = await apiClient.get(endpoints.entityPayees, undefined, { id: ACME, q: 'bluefin' })

    // Assert
    expect(items).toEqual([
      {
        id: expect.any(String),
        name: 'Bluefin Software Inc',
        type: 'business',
        country: 'US',
        currency: 'USD',
        account: '••••5567',
        lastPaidAt: expect.any(String),
        payments: 2,
        openPayments: [{ id: 'PAY-10473', status: 'processing', amount: 4_750_00, currency: 'USD' }],
      },
    ])
  })

  it('answers with a page of the payees asked for, by name, and how many there are in all', async () => {
    // Act
    const page = await apiClient.get(endpoints.entityPayees, undefined, {
      id: ACME,
      currency: 'GBP',
      page: 2,
      pageSize: 3,
    })

    // Assert
    expect(page).toMatchObject({ items: [{ name: 'Northwind Traders Ltd' }], total: 4 })
  })

  it('keeps one entity’s payees from another’s', async () => {
    // Act
    const page = await apiClient.get(endpoints.entityPayees, undefined, { id: BETA })

    // Assert
    expect(page.total).toBe(0)
  })
})

describe('deleting a payee, and restoring it', () => {
  const pathOf = (entityId: string, payeeId: string) => `/entities/${entityId}/payees/${payeeId}`
  const deletePayee = (entityId: string, payeeId: string) => sendRaw('DELETE', pathOf(entityId, payeeId))
  const restorePayee = (entityId: string, payeeId: string) => sendRaw('POST', `${pathOf(entityId, payeeId)}/restore`)

  const BOTH = [
    ['deleting', deletePayee],
    ['restoring', restorePayee],
  ] as const

  const payees = (q?: string) => apiClient.get(endpoints.entityPayees, undefined, { id: ACME, q })
  const summary = () => apiClient.get(endpoints.entitySummary, undefined, { id: ACME })
  /** The seeded payment to Straits Marine, which is sent. */
  const pastPayment = () => apiClient.get(endpoints.entityPayment, undefined, { id: ACME, paymentId: 'PAY-10471' })

  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('answers with the payee it deleted, its account masked, and leaves it out of the list and the summary', async () => {
    // Arrange
    const [straits] = (await payees('straits')).items
    const before = await summary()

    // Act
    const response = await deletePayee(ACME, STRAITS)
    const answer = await response.json()

    // Assert
    expect(response.status).toBe(200)
    expect(answer).toEqual(straits)
    expect(answer.account).toBe('••••4418')
    expect((await payees('straits')).total).toBe(0)
    expect((await summary()).payees).toEqual({
      total: before.payees.total - 1,
      countries: before.payees.countries.filter((country) => country !== 'SG'),
      currencies: before.payees.currencies.filter((currency) => currency !== 'SGD'),
    })
  })

  it('leaves the payments to a deleted payee as they were', async () => {
    // Arrange
    const before = await pastPayment()

    // Act
    await deletePayee(ACME, STRAITS)

    // Assert
    expect(before).toMatchObject({ payeeId: STRAITS, payee: 'Straits Marine Pte Ltd' })
    expect(await pastPayment()).toEqual(before)
  })

  it('answers with the payee it restored, and puts everything back as it was', async () => {
    // Arrange
    const before = [await payees(), await summary(), await pastPayment()]
    const deleted = await (await deletePayee(ACME, STRAITS)).json()

    // Act
    const response = await restorePayee(ACME, STRAITS)

    // Assert
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(deleted)
    expect([await payees(), await summary(), await pastPayment()]).toEqual(before)
  })

  it('refuses to delete one with an open payment (409), and keeps it', async () => {
    // Act
    const response = await deletePayee(ACME, NORTHWIND)

    // Assert
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'payee_has_open_payments' })
    expect((await payees('northwind')).total).toBe(1)
  })

  it.each(BOTH)('gives the same answer to %s twice', async (_, change) => {
    // Arrange
    await deletePayee(ACME, STRAITS)
    const first = await change(ACME, STRAITS)

    // Act
    const second = await change(ACME, STRAITS)

    // Assert
    expect(second.status).toBe(200)
    expect(await second.json()).toEqual(await first.json())
  })

  describe.each(BOTH)('%s', (_, change) => {
    it.each([
      ['a payee there isn’t', ACME, 'pye_nobody00'],
      ['another entity’s payee', BETA, STRAITS],
    ])('answers 404 for %s', async (_case, entityId, payeeId) => {
      // Act
      const response = await change(entityId, payeeId)

      // Assert
      expect(response.status).toBe(404)
      expect(await response.json()).toMatchObject({ code: 'payee_not_found' })
    })

    it.each([
      ['a viewer', EPSILON, 'role_not_allowed'],
      ['an inactive entity', DELTA, 'entity_inactive'],
      ['an entity in preview', MU, 'entity_not_live'],
    ])('is refused to %s (403)', async (_case, entityId, code) => {
      // Act
      const response = await change(entityId, STRAITS)

      // Assert
      expect(response.status).toBe(403)
      expect(await response.json()).toMatchObject({ code })
    })
  })
})
