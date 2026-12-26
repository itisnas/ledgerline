import { describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type SimulateInbound } from '@/contract'
import { DELTA_MAIN, EPSILON_OPERATING, VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'

startMockServer()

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

describe('Demo controls: simulate inbound payment', () => {
  const pay = (changes: Partial<SimulateInbound> = {}) =>
    apiClient.send(endpoints.simulateInbound, {
      accountId: VENDORS,
      currency: 'GBP',
      amount: 12_500_00,
      payer: 'Northwind Traders',
      ...changes,
    })

  const vendors = async () => {
    const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })

    return accounts.find((account) => account.id === VENDORS)
  }

  it('adds a payment in at the top of the ledger, and its amount to the account', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const line = await pay()

    // Assert
    const [latest] = await apiClient.get(endpoints.entityTransactions, undefined, { id: ACME })
    expect(latest).toEqual(line)
    expect(line).toMatchObject({ type: 'Payment in', description: 'Northwind Traders', amount: 12_500_00 })
    expect((await vendors())?.balances[0]).toMatchObject({ currency: 'GBP', amount: 973_698_16 + 12_500_00 })
  })

  it('opens a balance in a currency the account didn’t hold', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    await pay({ currency: 'NOK' })

    // Assert
    expect((await vendors())?.balances.at(-1)).toEqual({ currency: 'NOK', amount: 12_500_00 })
  })

  it('pays into any live entity, whatever the user’s role in it', async () => {
    // Arrange: Andrew is a Viewer at Epsilon.
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const line = await pay({ accountId: EPSILON_OPERATING })

    // Assert
    expect(line.accountId).toBe(EPSILON_OPERATING)
  })

  it.each([
    ['an inactive entity’s account', DEMO_EMAIL.andrew, DELTA_MAIN],
    ['someone else’s account', DEMO_EMAIL.sam, VENDORS],
  ])('is 404 for %s', async (_whose, email, accountId) => {
    // Arrange
    await signInAs(email)

    // Act
    const error = await failure(pay({ accountId }))

    // Assert
    expect(error?.status).toBe(404)
  })

  it('is 401 signed out', async () => {
    // Act
    const error = await failure(pay())

    // Assert
    expect(error?.status).toBe(401)
  })
})
