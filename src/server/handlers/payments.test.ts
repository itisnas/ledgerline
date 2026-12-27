import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Payment } from '@/contract'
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

/** How many payments are in each status. */
function byStatus(payments: Payment[]) {
  const counts: Record<string, number> = {}
  for (const { status } of payments) counts[status] = (counts[status] ?? 0) + 1

  return counts
}

describe('an entity’s payments (canvas Payments)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('gives Acme 25 single payments in the spec’s statuses, and one batch', async () => {
    // Act
    const payments = await paymentsOf(ACME)

    // Assert
    const singles = payments.filter((payment) => payment.kind === 'Single')
    expect(payments).toHaveLength(26)
    expect(byStatus(singles)).toEqual({
      'Awaiting approval': 4,
      Scheduled: 2,
      Draft: 2,
      Failed: 3,
      Processing: 2,
      Sent: 2,
      Approved: 2,
      Completed: 6,
      Rejected: 1,
      Cancelled: 1,
    })
  })

  it('numbers Acme’s payments in the order they were created, the newest 15 as the board has them', async () => {
    // Act
    const payments = await paymentsOf(ACME)

    // Assert
    const newestFirst = payments.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    expect(newestFirst.slice(0, 15).map(({ id, reference }) => `${id} ${reference}`)).toEqual([
      'PAY-10482 NW-2291',
      'PAY-10481 INV 7781',
      'PAY-10480 HP-1104',
      'PAY-10479 ARD-Q4-FEE',
      'BATCH-2207 DEC-SUPPLIERS',
      'PAY-10478 KF-DEC-RENT',
      'PAY-10477 MF-LEGAL-11',
      'PAY-10476 LC-INV-889',
      'PAY-10475 OAK-5521',
      'PAY-10474 BWM-2026-14',
      'PAY-10473 BF-SUB-DEC',
      'PAY-10472 AR-PO-3381',
      'PAY-10471 SM-0912',
      'PAY-10470 HL-DEC-01',
      'PAY-10469 SC-1209',
    ])

    const singles = newestFirst.filter((payment) => payment.kind === 'Single').map(({ id }) => id)
    expect(singles).toEqual(singles.toSorted().toReversed())
  })

  it('says when each scheduled payment goes, and gives no other payment a date', async () => {
    // Act
    const payments = await paymentsOf(ACME)

    // Assert
    const dated = payments.filter((payment) => payment.kind === 'Single' && payment.scheduledFor)
    expect(dated.map(({ id, status }) => [id, status])).toEqual([
      ['PAY-10478', 'Scheduled'],
      ['PAY-10476', 'Scheduled'],
    ])
  })

  it('holds BATCH-2207’s 22 payments to 12 payees, the first three as the board has them', async () => {
    // Act
    const { payments } = await acmeBatch()

    // Assert
    expect(payments).toHaveLength(22)
    expect(new Set(payments.map(({ payee }) => payee)).size).toBe(12)
    expect(payments.slice(0, 3).map(({ payee, reference }) => [payee, reference])).toEqual([
      ['Oakfield Catering', 'OC-1188'],
      ['Pell & Rowe', 'PR-DEC'],
      ['Viera Atelier SL', 'VA-0931'],
    ])
  })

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
