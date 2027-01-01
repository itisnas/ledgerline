import { describe, expect, it } from 'vitest'
import type { Transaction } from '@/contract'
import { inboundLine, ledgerOf, matchingLines, withBalances } from './ledger'

const line = (id: string, accountId: string, changes: Partial<Transaction> = {}): Transaction => ({
  id,
  entityId: 'ent_acme',
  accountId,
  at: '2026-12-14T08:05:00Z',
  description: 'Hollis Retail plc',
  type: 'payment_in',
  reference: 'HR-PO-5521',
  amount: 62_400_00,
  currency: 'GBP',
  ...changes,
})

const ids = (lines: Transaction[]) => lines.map(({ id }) => id)

describe('ledgerOf (spec: an account’s transactions are one ledger filtered to the account)', () => {
  it('keeps only the account’s own lines, in the ledger’s order', () => {
    // Arrange
    const ledger = [line('t1', 'vendors'), line('t2', 'clients'), line('t3', 'vendors')]

    // Act
    const own = ledgerOf(ledger, 'vendors')

    // Assert
    expect(own.map((transaction) => transaction.id)).toEqual(['t1', 't3'])
  })
})

describe('matchingLines (spec: filters by account, currency, type, date range and search)', () => {
  const ledger = [
    // 23:30 UTC in July is already the next day in the UK.
    line('late', 'vendors', { at: '2026-07-14T23:30:00Z' }),
    line('fee', 'vendors', { type: 'fee', description: 'Monthly account fee', reference: 'FEE-2026-06' }),
    line('euros', 'clients', { currency: 'EUR', at: '2026-07-13T09:00:00Z' }),
  ]

  it.each<[string, Parameters<typeof matchingLines>[1], string[]]>([
    ['nothing', {}, ['late', 'fee', 'euros']],
    ['an account', { accountId: 'clients' }, ['euros']],
    ['a currency', { currency: 'GBP' }, ['late', 'fee']],
    ['a type', { type: 'fee' }, ['fee']],
    ['words in the description, whatever their case', { q: ' ACCOUNT fee ' }, ['fee']],
    ['words in the reference', { q: 'fee-2026' }, ['fee']],
    ['the UK day it starts on', { from: '2026-07-15', to: '2026-07-15' }, ['late']],
    ['the day it ends on, that day included', { to: '2026-07-13' }, ['euros']],
    ['several at once', { accountId: 'vendors', currency: 'GBP', type: 'fee' }, ['fee']],
  ])('filtered by %s', (_by, filter, expected) => {
    // Act
    const matching = matchingLines(ledger, filter)

    // Assert
    expect(ids(matching)).toEqual(expected)
  })
})

describe('withBalances (canvas TransactionsRunning: running balance after each line)', () => {
  it('ends on what each account holds now, each earlier line on what it held then', () => {
    // Arrange: the latest first, with two accounts' lines, and one's in two currencies, among each other.
    const accounts = [
      {
        id: 'vendors',
        balances: [
          { currency: 'GBP' as const, amount: 100_00 },
          { currency: 'EUR' as const, amount: 5_00 },
        ],
      },
      { id: 'clients', balances: [{ currency: 'GBP' as const, amount: 7_00 }] },
    ]
    const ledger = [
      line('out', 'vendors', { amount: -30_00 }),
      line('elsewhere', 'clients', { amount: 2_00 }),
      line('euros', 'vendors', { amount: 1_00, currency: 'EUR' }),
      line('in', 'vendors', { amount: 50_00 }),
      line('first', 'vendors', { amount: 10_00 }),
      line('elsewhere first', 'clients', { amount: 5_00 }),
    ]

    // Act
    const lines = withBalances(ledger, accounts)

    // Assert
    expect(lines.map(({ id, balanceAfter }) => [id, balanceAfter])).toEqual([
      ['out', 100_00],
      ['elsewhere', 7_00],
      ['euros', 5_00],
      ['in', 130_00],
      ['first', 80_00],
      ['elsewhere first', 5_00],
    ])
  })
})

describe('withBalances, given accounts that don’t hold a line’s currency', () => {
  it('fails, rather than make a balance up', () => {
    // Arrange
    const account = { id: 'vendors', balances: [{ currency: 'GBP' as const, amount: 100_00 }] }

    // Act
    const work = () => withBalances([line('dollars', 'vendors', { currency: 'USD' })], [account])

    // Assert
    expect(work).toThrow('vendors holds no USD, yet has line dollars')
  })
})

describe('inboundLine (spec: Simulate inbound payment)', () => {
  it.each([
    ['GBP' as const, 'faster_payments'],
    ['EUR' as const, 'sepa_credit_transfer'],
    ['USD' as const, 'swift'],
  ])('is a payment in from the payer, %s by %s', (currency, rail) => {
    // Arrange
    const asked = { accountId: 'vendors', currency, amount: 12_500_00, payer: 'Northwind Traders' }

    // Act
    const inbound = inboundLine(asked, 'ent_acme', { id: 'INB-1', at: '2026-12-15T12:00:00Z' })

    // Assert
    expect(inbound).toMatchObject({
      accountId: 'vendors',
      type: 'payment_in',
      description: 'Northwind Traders',
      amount: 12_500_00,
      currency,
      inbound: { payer: 'Northwind Traders', rail },
    })
  })
})
