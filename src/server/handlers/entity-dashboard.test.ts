import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type TransactionLine } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, BETA, DELTA, EPSILON, GAMMA, ZETA } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

/** Every line: no seeded ledger has more than a page holds at most. */
const ledgerOf = async (id: string) =>
  (await apiClient.get(endpoints.entityTransactions, undefined, { id, pageSize: 100 })).items

describe('an entity dashboard’s data (canvas EntityDash)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('moves money between Beta and its sub-account Gamma as internal transfers, not payments', async () => {
    // Arrange
    const transfers = (ledger: TransactionLine[]) =>
      ledger
        .filter((transaction) => transaction.type === 'internal_transfer')
        .map(({ description, amount }) => [description, amount])

    // Act
    const [betaPayments, gammaPayments, betaLedger, gammaLedger] = await Promise.all([
      apiClient.get(endpoints.entityPayments, undefined, { id: BETA }),
      apiClient.get(endpoints.entityPayments, undefined, { id: GAMMA }),
      ledgerOf(BETA),
      ledgerOf(GAMMA),
    ])

    // Assert
    const payees = [...betaPayments.items, ...gammaPayments.items].map((payment) => payment.payee)
    expect(payees).not.toContain('Gamma Services')
    expect(payees).not.toContain('Beta Industries')

    expect(transfers(betaLedger)).toEqual([
      ['Transfer to Gamma Services', -40_000_00],
      ['Transfer from Gamma Services', 2_500_00],
    ])
    expect(transfers(gammaLedger)).toEqual([
      ['Transfer from Beta Industries', 40_000_00],
      ['Transfer to Beta Industries', -2_500_00],
    ])
  })

  it('books every seeded ledger line in a currency its account holds', async () => {
    // Act
    const entities = await Promise.all(
      [ACME, BETA, GAMMA, EPSILON, ZETA, DELTA].map(async (id) => ({
        accounts: await apiClient.get(endpoints.entityAccounts, undefined, { id }),
        ledger: await ledgerOf(id),
      })),
    )

    // Assert
    const strays = entities.flatMap(({ accounts, ledger }) =>
      ledger.filter((transaction) => {
        const account = accounts.find((candidate) => candidate.id === transaction.accountId)

        return !account?.balances.some((balance) => balance.currency === transaction.currency)
      }),
    )
    expect(strays.map((transaction) => transaction.id)).toEqual([])
  })

  it('lists Beta’s sub-accounts with their accounts’ balances (canvas EntityDash, Beta)', async () => {
    // Act
    const subAccounts = await apiClient.get(endpoints.entitySubAccounts, undefined, { id: BETA })

    // Assert
    expect(
      subAccounts.map(({ name, purpose, accounts, balances }) => [
        name,
        purpose,
        accounts,
        balanceEstimate(balances, 'GBP'),
      ]),
    ).toEqual([['Gamma Services', 'client_funds', 2, 612_480_35]])
  })

  it('sums up Acme: its accounts, requests, payments and payees', async () => {
    // Act
    const summary = await apiClient.get(endpoints.entitySummary, undefined, { id: ACME })

    // Assert
    expect(summary).toEqual({
      accounts: 3,
      ibanRequests: 1,
      ibanRequestsInReview: 1,
      subAccountRequests: 1,
      relatedAccounts: 0,
      payments: { all: 26, awaitingApproval: 5, scheduled: 2, drafts: 2, failed: 3 },
      paymentCurrencies: expect.arrayContaining(['GBP', 'EUR', 'USD', 'AUD']),
      payees: {
        total: 12,
        countries: expect.arrayContaining(['GB', 'DE', 'NL', 'US', 'FR', 'SG', 'AU', 'AE', 'CN']),
        currencies: expect.arrayContaining(['GBP', 'EUR', 'USD', 'SGD', 'AUD', 'AED', 'CNY']),
      },
    })
  })

  it.each([
    ['a parent’s sub-account’s two accounts', BETA],
    ['a sub-account’s parent’s two accounts', GAMMA],
  ])('counts the accounts a transfer could also use: %s', async (_whose, id) => {
    // Act
    const summary = await apiClient.get(endpoints.entitySummary, undefined, { id })

    // Assert
    expect(summary.relatedAccounts).toBe(2)
  })

  it('lists Acme’s payments, the last updated first', async () => {
    // Act
    const payments = await apiClient.get(endpoints.entityPayments, undefined, { id: ACME, pageSize: 5 })

    // Assert
    expect(payments.items.map((payment) => payment.payee)).toEqual([
      'Marlow & Finch LLP',
      'Northwind Traders Ltd',
      'Corvo Logistics GmbH',
      'Bluefin Software Inc',
      'Straits Marine Pte Ltd',
    ])
  })

  it('lists Acme’s ledger, the latest first, with Vendors’ lines as the canvas has them', async () => {
    // Act
    const transactions = await ledgerOf(ACME)

    // Assert
    const dates = transactions.map((transaction) => transaction.at)
    expect(dates).toEqual(dates.toSorted().toReversed())
    expect(
      transactions
        .filter((transaction) => transaction.accountId === VENDORS)
        .map(({ description, type, reference, amount, currency }) => [description, type, reference, amount, currency]),
    ).toEqual([
      ['Trade TRD-5521 · Sell GBP', 'fx_sell', 'TRD-5521', -50_000_00, 'GBP'],
      ['Trade TRD-5521 · Buy USD', 'fx_buy', 'TRD-5521', 63_580_00, 'USD'],
      ['Corvo Logistics GmbH', 'payment_in', 'INV-0039', 18_000_00, 'EUR'],
      ['Straits Marine Pte Ltd · 5,420.00 SGD', 'payment_out', 'SM-0912', -3_201_12, 'GBP'],
      ['Transfer to Contractors', 'internal_transfer', 'Q4 float', -25_000_00, 'GBP'],
      ['Hollis Retail plc', 'payment_in', 'HR-PO-5521', 62_400_00, 'GBP'],
      ['Trade TRD-5517 · Sell GBP', 'fx_sell', 'TRD-5517', -20_000_00, 'GBP'],
      ['Trade TRD-5517 · Buy SEK', 'fx_buy', 'TRD-5517', 264_280_00, 'SEK'],
      ['Harbourline Ltd', 'payment_out', 'HL-DEC-01', -9_800_00, 'GBP'],
      ['Southern Cross Supplies Pty Ltd · 7,010.69 AUD', 'payment_out', 'SC-1209', -3_632_48, 'GBP'],
      ['SWIFT fee · PAY-10469', 'fee', 'PAY-10469', -15_00, 'GBP'],
      ['Trade TRD-5515 · Sell EUR', 'fx_sell', 'TRD-5515', -18_000_00, 'EUR'],
      ['Trade TRD-5515 · Buy GBP', 'fx_buy', 'TRD-5515', 15_201_00, 'GBP'],
      ['Abbot Packaging Ltd', 'payment_out', 'AP-3390', -4_120_00, 'GBP'],
      ['Trade TRD-5514 · Sell GBP', 'fx_sell', 'TRD-5514', -12_000_00, 'GBP'],
      ['Hollis Retail plc', 'payment_in', 'HR-PO-5502', 38_750_00, 'GBP'],
    ])
  })

  it('says who paid in on every inbound payment, and on nothing else', async () => {
    // Arrange
    const ledgers = await Promise.all([ACME, BETA, GAMMA, EPSILON, ZETA, DELTA].map(ledgerOf))

    // Act
    const lines = await Promise.all(
      ledgers
        .flat()
        .map(({ entityId, id }) =>
          apiClient.get(endpoints.entityTransaction, undefined, { id: entityId, transactionId: id }),
        ),
    )

    // Assert
    const wrong = lines.filter((line) => (line.type === 'payment_in') !== Boolean(line.inbound))
    expect(wrong.map(({ id }) => id)).toEqual([])
  })

  it('never takes an account below zero, whichever line its running balance is read at', async () => {
    // Act
    const ledgers = await Promise.all([ACME, BETA, GAMMA, EPSILON, ZETA].map(ledgerOf))

    // Assert
    const overdrawn = ledgers.flat().filter(({ balanceAfter }) => balanceAfter < 0)
    expect(overdrawn.map(({ id }) => id)).toEqual([])
  })

  it('Vendors’ pending is Acme’s payments approved but not yet sent, as its caption says', async () => {
    // Act
    const [approved, accounts] = await Promise.all([
      apiClient.get(endpoints.entityPayments, undefined, { id: ACME, status: 'approved' }),
      apiClient.get(endpoints.entityAccounts, undefined, { id: ACME }),
    ])

    // Assert
    const vendors = accounts.find((account) => account.name === 'Vendors')
    const pending = vendors?.balances.filter((balance) => balance.pending)
    expect(approved.items.map((payment) => [payment.accountId, payment.currency, payment.amount])).toEqual(
      pending?.map((balance) => [VENDORS, balance.currency, balance.pending]),
    )
  })

  it('counts each account’s ledger, so its transactions can be drawn before they arrive', async () => {
    // Act
    const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })

    // Assert
    expect(accounts.map((account) => [account.name, account.transactions])).toEqual([
      ['Vendors', 16],
      ['Contractors', 8],
      ['Clients', 6],
    ])
  })
})
