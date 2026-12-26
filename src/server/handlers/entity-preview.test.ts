import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { ACME, DELTA, KAPPA, LAMBDA, MU, NU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

const previewOf = (id: string) => apiClient.get(endpoints.entityPreview, undefined, { id })

describe('an entity’s banking preview (canvas EntityMu)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it.each([
    ['a draft', MU],
    ['one in review', KAPPA],
    ['one sent back for more information', LAMBDA],
  ])('gives %s sample accounts, payments, trades and transactions', async (_status, id) => {
    // Act
    const { accounts, payments, trades, transactions } = await previewOf(id)

    // Assert
    expect(accounts.map(({ name, balances }) => [name, balanceEstimate(balances, 'GBP')])).toEqual([
      ['Main account', 96_200_00],
      ['Suppliers', 32_200_00],
    ])
    expect(payments.map(({ payee, status, amount, currency }) => [payee, status, amount, currency])).toEqual([
      ['Supplier in Guangzhou', 'Completed', 14_500_00, 'CNY'],
      ['Retailer in Hamburg', 'Awaiting approval', 3_200_00, 'EUR'],
      ['Freight forwarder', 'Processing', 1_850_00, 'GBP'],
    ])
    expect(trades.map(({ sell, buy, rate, bought, status }) => [sell, buy, rate, bought, status])).toEqual([
      ['GBP', 'CNY', 9.184, 91_840_00, 'Settled'],
      ['EUR', 'GBP', 0.845, 4_225_00, 'Pending'],
      ['GBP', 'AED', 4.671, 23_355_00, 'Settled'],
    ])
    expect(
      transactions.map(({ description, type, account, amount, currency }) => [
        description,
        type,
        account,
        amount,
        currency,
      ]),
    ).toEqual([
      ['Retailer in Hamburg', 'Payment in', 'Main account', 18_500_00, 'EUR'],
      ['Supplier in Guangzhou', 'Payment out', 'Suppliers', -14_500_00, 'CNY'],
      ['Transfer to Suppliers', 'Internal transfer', 'Main account', -5_000_00, 'GBP'],
      ['Monthly account fee', 'Fee', 'Main account', -25_00, 'GBP'],
    ])
  })

  it('never holds a bank detail, real or fake', async () => {
    // Act
    const preview = await previewOf(MU)

    // Assert
    expect(JSON.stringify(preview)).not.toMatch(/iban|beneficiary|LDGR|GB\d\d/i)
  })

  it.each([
    ['a live entity', ACME],
    ['an inactive one', DELTA],
    ['a rejected application', NU],
  ])('is 404 for %s, which has no preview', async (_status, id) => {
    // Act
    const error = await previewOf(id).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(404)
  })

  it('is 404 for an entity that isn’t the user’s', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await previewOf(MU).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(404)
  })
})
