import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type PaymentsAsked } from '@/contract'
import { ACME, BETA, DELTA, EPSILON, GAMMA, THETA, ZETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

const paymentsPage = (id: string, query: PaymentsAsked = {}) =>
  apiClient.get(endpoints.entityPayments, undefined, { id, ...query })
/** Every payment of an entity's: no seeded one has more than a page holds at most. */
const paymentsOf = async (id: string) => (await paymentsPage(id, { pageSize: 100 })).items
const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })
const summaryOf = (id: string) => apiClient.get(endpoints.entitySummary, undefined, { id })

async function acmeBatch() {
  const batch = (await paymentsOf(ACME)).find((payment) => payment.kind === 'bulk')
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
        const paidFrom = payment.kind === 'bulk' ? payment.payments : [payment]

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
      apiClient.get(endpoints.entityTransactions, undefined, { id: ACME, type: 'payment_out', pageSize: 100 }),
    ])

    // Assert
    const paid = new Set(payments.map(({ accountId, reference }) => `${accountId} ${reference}`))
    const unexplained = ledger.items.filter(({ accountId, reference }) => !paid.has(`${accountId} ${reference}`))
    expect(unexplained.map(({ id }) => id)).toEqual([])
  })

  it('counts none for an entity that has made no payments', async () => {
    // Act
    const { payments } = await summaryOf(THETA)

    // Assert
    expect(payments).toEqual({ all: 0, awaitingApproval: 0, scheduled: 0, drafts: 0, failed: 0 })
  })
})

describe('asking for payments', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('answers a page of 25, and how many there are', async () => {
    // Act
    const { items, ...page } = await paymentsPage(ACME)

    // Assert
    expect(page).toEqual({ page: 1, pageSize: 25, total: 26 })
    expect(items).toHaveLength(25)
  })

  it('filters and sorts every payment before it takes the page', async () => {
    // Act
    const { items, ...page } = await paymentsPage(ACME, { status: 'completed', sort: 'id', page: 2, pageSize: 4 })

    // Assert
    expect(page).toEqual({ page: 2, pageSize: 4, total: 6 })
    expect(items.map(({ id }) => id)).toEqual(['PAY-10469', 'PAY-10470'])
  })

  it.each([
    ['a filter there isn’t', 'colour=red', 'query'],
    ['a status there isn’t', 'status=Lost', 'status'],
    ['a sort there isn’t', 'sort=payee', 'sort'],
    ['more than 100 a page', 'pageSize=101', 'pageSize'],
    ['an amount left empty', 'max=', 'max'],
    ['an amount of only a space', 'min=%20', 'min'],
    ['a page not written in digits', 'page=1e1', 'page'],
    ['two statuses at once', 'status=Failed&status=Draft', 'status'],
  ])('refuses %s (400), naming it, rather than answer with the wrong payments', async (_, query, named) => {
    // Act
    const response = await sendRaw('GET', `/entities/${ACME}/payments?${query}`)

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors)).toEqual([named])
  })
})

describe('one payment', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  const payment = (paymentId: string) => apiClient.get(endpoints.entityPayment, undefined, { id: ACME, paymentId })

  it('is found by its id, whichever page it is on', async () => {
    // Act
    const { id, payee } = await payment('PAY-10458')

    // Assert
    expect([id, payee]).toEqual(['PAY-10458', 'Fernhill Design Studio'])
  })

  it('says what has happened to it, and who can still approve it', async () => {
    // Act
    const { history, approvalsNeeded, approvers } = await payment('PAY-10482')

    // Assert
    expect(history.map(({ type, by }) => [type, by?.name])).toEqual([
      ['created', 'Sara Okafor'],
      ['approved', 'Priya Shah'],
    ])
    expect(approvalsNeeded).toBe(2)
    expect(approvers.map(({ name }) => name)).toEqual(['Andrew Mensah', 'Tom Ellis'])
  })

  it('holds the caller to the role Demo controls chose, and never sends anyone’s limit', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'viewer' } })

    // Act
    const response = await sendRaw('GET', `/entities/${ACME}/payments/PAY-10482`)

    // Assert
    expect((await response.json()).approvers).toEqual([{ id: 'u-tom', name: 'Tom Ellis' }])
  })

  it('says when it moves and how, and where a single payment goes', async () => {
    // Act
    const abroad = await payment('PAY-10466')

    // Assert
    const sent = abroad.history.find(({ type }) => type === 'sent')

    expect(abroad).toMatchObject({
      valueDate: sent?.at.slice(0, 10),
      payeeBank: 'Al Waha Bank',
      payeeBic: 'WAHAAEAD',
      rail: 'swift',
      purposeCode: 'GDDS',
    })
  })

  it('says what converting it cost once it is sent, as Acme’s ledger has it', async () => {
    // Arrange
    const converted = (await paymentsOf(ACME)).filter(
      (one) => one.kind === 'single' && one.fromCurrency !== one.currency,
    )
    const ledger = await apiClient.get(endpoints.entityTransactions, undefined, { id: ACME, pageSize: 100 })
    const taken = (reference: string) =>
      Math.abs(ledger.items.find((line) => line.reference === reference)?.amount ?? 0)

    // Act
    const details = await Promise.all(converted.map(({ id }) => payment(id)))

    // Assert
    const costs = details.map((one) => ({ id: one.id, ...(one.kind === 'single' && one.conversion) }))

    expect(costs).toEqual([
      { id: 'PAY-10473' },
      { id: 'PAY-10471', sold: taken('SM-0912'), rate: 1.693157, fee: taken('PAY-10471') },
      { id: 'PAY-10469', sold: taken('SC-1209'), rate: 1.93, fee: taken('PAY-10469') },
    ])

    const arrived = details.flatMap((one) =>
      one.kind === 'single' && one.conversion ? [Math.round(one.conversion.sold * one.conversion.rate)] : [],
    )

    expect(arrived).toEqual([5_420_00, 7_010_69])
  })

  it('keeps what only a payment opened on its own says out of the list', async () => {
    // Act
    const response = await sendRaw('GET', `/entities/${ACME}/payments`)

    // Assert
    const [listed] = (await response.json()).items

    expect(listed).not.toHaveProperty('history')
    expect(listed).not.toHaveProperty('payeeBic')
  })

  it.each([
    ['there isn’t', 'PAY-1'],
    ['another of the user’s entities made', 'PAY-20118'],
  ])('is missing (404) when it is one %s', async (_, paymentId) => {
    // Act
    const answer = payment(paymentId)

    // Assert
    await expect(answer).rejects.toMatchObject({ status: 404, problem: { code: 'payment_not_found' } })
  })
})
