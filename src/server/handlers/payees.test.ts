import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, BETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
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
