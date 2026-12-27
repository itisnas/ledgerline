import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, BETA, DELTA, EPSILON, GAMMA, THETA, ZETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

const paymentsOf = (id: string) => apiClient.get(endpoints.entityPayments, undefined, { id })
const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })
const summaryOf = (id: string) => apiClient.get(endpoints.entitySummary, undefined, { id })

async function acmeBatch() {
  const batch = (await paymentsOf(ACME)).find((payment) => payment.kind === 'Bulk')
  if (!batch) throw new Error('Acme has no batch')

  return batch
}

describe('an entity’s payments (canvas Payments)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('adds BATCH-2207’s payments up to the board’s three totals, the batch’s own amount the one in pounds', async () => {
    // Act
    const { amount, currency, payments } = await acmeBatch()

    // Assert
    const totals: Record<string, number> = {}
    for (const payment of payments) totals[payment.currency] = (totals[payment.currency] ?? 0) + payment.amount

    expect(totals).toEqual({ GBP: 48_920_00, EUR: 6_300_00, USD: 2_840_00 })
    expect([amount, currency]).toEqual([48_920_00, 'GBP'])
  })

  it('takes every payment from an account of its entity’s that holds the currency it is paid from', async () => {
    // Act
    const entities = await Promise.all(
      [ACME, BETA, GAMMA, EPSILON, ZETA, DELTA].map(async (id) => ({
        accounts: await accountsOf(id),
        payments: await paymentsOf(id),
      })),
    )

    // Assert
    const strays = entities.flatMap(({ accounts, payments }) =>
      payments.filter((payment) => {
        const account = accounts.find(({ id }) => id === payment.accountId)
        const paidFrom = payment.kind === 'Bulk' ? payment.payments : [payment]

        return !paidFrom.every(({ fromCurrency }) =>
          account?.balances.some(({ currency }) => currency === fromCurrency),
        )
      }),
    )
    expect(strays.map(({ id }) => id)).toEqual([])
  })

  it('has a payment for every payment out in Acme’s ledger, from the same account', async () => {
    // Act
    const [payments, ledger] = await Promise.all([
      paymentsOf(ACME),
      apiClient.get(endpoints.entityTransactions, undefined, { id: ACME }),
    ])

    // Assert
    const paid = new Set(payments.map(({ accountId, reference }) => `${accountId} ${reference}`))
    const unexplained = ledger.filter(
      ({ type, accountId, reference }) => type === 'Payment out' && !paid.has(`${accountId} ${reference}`),
    )
    expect(unexplained.map(({ id }) => id)).toEqual([])
  })

  it('counts none for an entity that has made no payments', async () => {
    // Act
    const { payments } = await summaryOf(THETA)

    // Assert
    expect(payments).toEqual({ all: 0, awaitingApproval: 0, scheduled: 0, drafts: 0, failed: 0 })
  })
})
