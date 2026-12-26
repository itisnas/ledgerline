import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type Transaction } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { api } from '@/server/http'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, BETA, DELTA, EPSILON, GAMMA, MU, THETA, ZETA } from '@/server/seeds/entity-ids'

startMockServer()

const getEntities = () => apiClient.get(endpoints.entities)

describe('GET /entities', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await getEntities().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(401)
  })

  it('lists all 13 seeded entities in the dashboard’s order', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    expect(entities.map((e) => e.name)).toEqual([
      'Acme Corp',
      'Beta Industries',
      'Gamma Services',
      'Epsilon Systems',
      'Zeta Holdings',
      'Theta Group',
      'Kappa Logistics',
      'Lambda Pay',
      'Mu Trading',
      'Nu Ventures',
      'Delta Solutions',
      'Eta Enterprises',
      'Iota Investments',
    ])
  })

  it('Gamma Services is a sub-account of Beta Industries, and Mu Trading is 2 of 7 sections in', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    const byId = new Map(entities.map((e) => [e.id, e]))
    expect(byId.get(GAMMA)).toMatchObject({ type: 'Sub-account', parentId: BETA })
    expect(byId.get(MU)).toMatchObject({ status: 'Draft', sectionsComplete: 2 })
  })

  it('answers with the role Demo controls chose for Andrew, and what waits for that role', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'Viewer' } })

    // Act
    const acme = (await getEntities()).find((entity) => entity.id === ACME)

    // Assert
    expect([acme?.role, acme?.awaitingApproval]).toEqual(['Viewer', { payments: 0, batches: 0 }])
  })

  it('says what waits for Andrew’s approval in each live entity, and nothing for an application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const entities = await getEntities()

    // Assert
    const waiting = new Map(entities.map((e) => [e.id, e.awaitingApproval]))
    expect(waiting.get(ACME)).toEqual({ payments: 3, batches: 1 })
    expect(waiting.get(THETA)).toEqual({ payments: 0, batches: 0 })
    expect(waiting.get(MU)).toBeUndefined()
  })
})

describe('an entity dashboard’s data (canvas EntityDash)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('opens every other live and inactive entity with the canvas’s accounts, each worth its balance estimate', async () => {
    // Act
    const estimates = await Promise.all(
      [BETA, EPSILON, THETA, DELTA].map(async (id) => {
        const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id })

        return accounts.map((account) => [
          account.name,
          account.balances.length,
          balanceEstimate(account.balances, 'GBP'),
        ])
      }),
    )

    // Assert
    expect(estimates).toEqual([
      [
        ['Operations', 4, 903_120_40],
        ['Payroll', 2, 585_795_20],
      ],
      [
        ['Client money', 3, 6_980_410_00],
        ['Operating', 2, 1_134_192_18],
        ['Safeguarding', 1, 100_000_00],
      ],
      [['Main account', 3, 0]],
      [['Main account', 2, 0]],
    ])
  })

  it('gives Theta no payments or trades, and Delta its history', async () => {
    // Act
    const [thetaPayments, thetaTrades, deltaPayments] = await Promise.all([
      apiClient.get(endpoints.entityPayments, undefined, { id: THETA }),
      apiClient.get(endpoints.entityTrades, undefined, { id: THETA }),
      apiClient.get(endpoints.entityPayments, undefined, { id: DELTA }),
    ])

    // Assert
    expect([thetaPayments.length, thetaTrades.length]).toEqual([0, 0])
    expect(deltaPayments.map((payment) => payment.payee)).toEqual([
      'Arden Supplies Ltd',
      'Final balance transfer',
      'Rhine Tools GmbH',
      'Arden Supplies Ltd',
      'Halcyon Office Ltd',
    ])
  })

  it('gives Beta, Gamma, Epsilon, Zeta and Delta 8, 8, 8, 9 and 10 ledger lines, in the spec’s 5 to 10', async () => {
    // Act
    const ledgers = await Promise.all(
      [BETA, GAMMA, EPSILON, ZETA, DELTA].map((id) => apiClient.get(endpoints.entityTransactions, undefined, { id })),
    )

    // Assert
    expect(ledgers.map((ledger) => ledger.length)).toEqual([8, 8, 8, 9, 10])
  })

  it('gives Beta, Gamma, Epsilon and Zeta 5 payments and 5 trades each (spec: seed data)', async () => {
    // Act
    const counts = await Promise.all(
      [BETA, GAMMA, EPSILON, ZETA].map(async (id) => [
        (await apiClient.get(endpoints.entityPayments, undefined, { id })).length,
        (await apiClient.get(endpoints.entityTrades, undefined, { id })).length,
      ]),
    )

    // Assert
    expect(counts).toEqual([
      [5, 5],
      [5, 5],
      [5, 5],
      [5, 5],
    ])
  })

  it('moves money between Beta and its sub-account Gamma as internal transfers, not payments', async () => {
    // Arrange
    const transfers = (ledger: Transaction[]) =>
      ledger
        .filter((transaction) => transaction.type === 'Internal transfer')
        .map(({ description, amount }) => [description, amount])

    // Act
    const [betaPayments, gammaPayments, betaLedger, gammaLedger] = await Promise.all([
      apiClient.get(endpoints.entityPayments, undefined, { id: BETA }),
      apiClient.get(endpoints.entityPayments, undefined, { id: GAMMA }),
      apiClient.get(endpoints.entityTransactions, undefined, { id: BETA }),
      apiClient.get(endpoints.entityTransactions, undefined, { id: GAMMA }),
    ])

    // Assert
    const payees = [...betaPayments, ...gammaPayments].map((payment) => payment.payee)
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
        ledger: await apiClient.get(endpoints.entityTransactions, undefined, { id }),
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
    ).toEqual([['Gamma Services', 'Client funds', 2, 612_480_35]])
  })

  it('lists no sub-accounts for an entity that holds none', async () => {
    // Act
    const subAccounts = await apiClient.get(endpoints.entitySubAccounts, undefined, { id: ACME })

    // Assert
    expect(subAccounts).toEqual([])
  })

  it('sums up Acme: its 3 accounts and its 1 virtual IBAN request in review', async () => {
    // Act
    const summary = await apiClient.get(endpoints.entitySummary, undefined, { id: ACME })

    // Assert
    expect(summary).toEqual({ accounts: 3, ibanRequests: 1, relatedAccounts: 0 })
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

  it('lists Acme’s accounts in the spec’s currencies, each worth the canvas’s balance estimate in pounds', async () => {
    // Act
    const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })

    // Assert
    expect(
      accounts.map((account) => [
        account.name,
        account.balances.map((balance) => balance.currency).join(' '),
        balanceEstimate(account.balances, 'GBP'),
      ]),
    ).toEqual([
      ['Vendors', 'GBP EUR USD CHF SEK', 1_245_987_50],
      ['Contractors', 'GBP EUR USD AUD CAD JPY', 842_350_00],
      ['Clients', 'GBP EUR USD SGD HKD AED CNY', 2_015_234_20],
    ])
  })

  it('lists Acme’s payments, the last updated first', async () => {
    // Act
    const payments = await apiClient.get(endpoints.entityPayments, undefined, { id: ACME })

    // Assert
    expect(payments.slice(0, 5).map((payment) => payment.payee)).toEqual([
      'Marlow & Finch LLP',
      'Northwind Traders Ltd',
      'Corvo Logistics GmbH',
      'Bluefin Software Inc',
      'Straits Marine Pte Ltd',
    ])
  })

  it('lists Acme’s 10 trades as the canvas’s Trades board has them, the last booked first', async () => {
    // Act
    const trades = await apiClient.get(endpoints.entityTrades, undefined, { id: ACME })

    // Assert
    expect(trades.map((trade) => `${trade.id} ${trade.sell}→${trade.buy} ${trade.status}`)).toEqual([
      'TRD-5521 GBP→USD Settled',
      'TRD-5520 GBP→EUR Pending',
      'TRD-5519 USD→JPY Settled',
      'TRD-5518 EUR→CHF Pending',
      'TRD-5517 GBP→SEK Settled',
      'TRD-5516 GBP→NOK Settled',
      'TRD-5515 EUR→GBP Settled',
      'TRD-5514 GBP→AED Settled',
      'TRD-5513 GBP→CNY Settled',
      'TRD-5512 USD→CAD Settled',
    ])
  })

  it('lists Acme’s ledger, the latest first, with Vendors’ lines as the canvas has them', async () => {
    // Act
    const transactions = await apiClient.get(endpoints.entityTransactions, undefined, { id: ACME })

    // Assert
    const dates = transactions.map((transaction) => transaction.at)
    expect(dates).toEqual(dates.toSorted().toReversed())
    expect(
      transactions
        .filter((transaction) => transaction.accountId === VENDORS)
        .map(({ description, type, reference, amount, currency }) => [description, type, reference, amount, currency]),
    ).toEqual([
      ['Trade TRD-5521 · Sell GBP', 'FX sell', 'TRD-5521', -50_000_00, 'GBP'],
      ['Trade TRD-5521 · Buy USD', 'FX buy', 'TRD-5521', 63_580_00, 'USD'],
      ['Corvo Logistics GmbH', 'Payment in', 'INV-0039', 18_000_00, 'EUR'],
      ['Straits Marine Pte Ltd', 'Payment out', 'SM-0912', -3_201_12, 'GBP'],
      ['Transfer to Contractors', 'Internal transfer', 'Q4 float', -25_000_00, 'GBP'],
      ['Hollis Retail plc', 'Payment in', 'HR-PO-5521', 62_400_00, 'GBP'],
      ['Trade TRD-5517 · Sell GBP', 'FX sell', 'TRD-5517', -20_000_00, 'GBP'],
      ['Trade TRD-5517 · Buy SEK', 'FX buy', 'TRD-5517', 264_280_00, 'SEK'],
      ['Harbourline Ltd', 'Payment out', 'HL-DEC-01', -9_800_00, 'GBP'],
      ['Trade TRD-5515 · Sell EUR', 'FX sell', 'TRD-5515', -18_000_00, 'EUR'],
      ['Trade TRD-5515 · Buy GBP', 'FX buy', 'TRD-5515', 15_201_00, 'GBP'],
    ])
  })

  it('Vendors’ pending is Acme’s payments approved but not yet sent, as its caption says', async () => {
    // Act
    const [payments, accounts] = await Promise.all([
      apiClient.get(endpoints.entityPayments, undefined, { id: ACME }),
      apiClient.get(endpoints.entityAccounts, undefined, { id: ACME }),
    ])

    // Assert
    const approved = payments.filter((payment) => payment.status === 'Approved')
    const vendors = accounts.find((account) => account.name === 'Vendors')
    const pending = vendors?.balances.filter((balance) => balance.pending)
    expect(approved.map((payment) => [payment.currency, payment.amount])).toEqual(
      pending?.map((balance) => [balance.currency, balance.pending]),
    )
  })

  it('counts each account’s ledger, so its transactions can be drawn before they arrive', async () => {
    // Act
    const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })

    // Assert
    expect(accounts.map((account) => [account.name, account.transactions])).toEqual([
      ['Vendors', 11],
      ['Contractors', 2],
      ['Clients', 2],
    ])
  })

  it('holds the canvas’s pending figures on Vendors, and pays them to ACME CORP LTD', async () => {
    // Act
    const accounts = await apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })

    // Assert
    const vendors = accounts.find((account) => account.name === 'Vendors')
    expect(vendors?.beneficiary).toBe('ACME CORP LTD')
    expect(vendors?.balances.map((balance) => [balance.currency, balance.pending ?? 0])).toEqual([
      ['GBP', 12_500_00],
      ['EUR', 2_100_00],
      ['USD', 0],
      ['CHF', 0],
      ['SEK', 0],
    ])
  })

  const ACME_PANELS: [string, () => Promise<unknown>][] = [
    ['summary', () => apiClient.get(endpoints.entitySummary, undefined, { id: ACME })],
    ['accounts', () => apiClient.get(endpoints.entityAccounts, undefined, { id: ACME })],
    ['IBAN requests', () => apiClient.get(endpoints.virtualIbanRequests, undefined, { id: ACME })],
    ['transactions', () => apiClient.get(endpoints.entityTransactions, undefined, { id: ACME })],
    ['payments', () => apiClient.get(endpoints.entityPayments, undefined, { id: ACME })],
    ['trades', () => apiClient.get(endpoints.entityTrades, undefined, { id: ACME })],
  ]

  it.each(ACME_PANELS)('the %s are 404 for an entity that isn’t the user’s', async (_panel, get) => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await get().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(404)
  })
})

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

  it('has Acme’s Treasury request with compliance (spec: seed data)', async () => {
    // Act
    const requests = await requestsOf(ACME)

    // Assert
    expect(requests.map(({ name, status, requestedBy }) => [name, status, requestedBy])).toEqual([
      ['Treasury', 'Pending', 'Andrew Mensah'],
    ])
  })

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

  it('answers a repeated Idempotency-Key with the first answer, and records the request once', async () => {
    // Arrange
    const asked = { name: 'Payroll', purpose: 'Paying staff salaries', currency: 'GBP' }
    const options = { params: { id: ACME }, idempotencyKey: 'payroll-request' }
    const first = await apiClient.send(endpoints.requestVirtualIban, asked, options)

    // Act
    const again = await apiClient.send(endpoints.requestVirtualIban, asked, options)

    // Assert
    expect(again).toEqual(first)
    expect((await requestsOf(ACME)).map((pending) => pending.name)).toEqual(['Treasury', 'Payroll'])
  })

  it('refuses a request without an Idempotency-Key with 400', async () => {
    // Arrange
    const url = new URL(api(`/entities/${ACME}/virtual-iban-requests`), location.origin)
    const body = JSON.stringify({ name: 'Payroll', purpose: 'Paying staff salaries', currency: 'GBP' })

    // Act
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })

    // Assert
    expect(response.status).toBe(400)
    expect((await requestsOf(ACME)).map((pending) => pending.name)).toEqual(['Treasury'])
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
    expect([error?.status, error?.problem?.title]).toEqual([403, 'This entity isn’t live yet.'])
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
