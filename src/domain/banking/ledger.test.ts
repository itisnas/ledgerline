import { describe, expect, it } from 'vitest'
import type { Transaction } from '@/contract'
import { inboundLine, ledgerOf, matchingLines, runningBalances } from './ledger'

const line = (id: string, accountId: string, changes: Partial<Transaction> = {}): Transaction => ({
  id,
  entityId: 'ent_acme',
  accountId,
  at: '2026-12-14T08:05:00Z',
  description: 'Hollis Retail plc',
  type: 'Payment in',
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
    line('fee', 'vendors', { type: 'Fee', description: 'Monthly account fee', reference: 'FEE-2026-06' }),
    line('euros', 'clients', { currency: 'EUR', at: '2026-07-13T09:00:00Z' }),
  ]

  it.each<[string, Parameters<typeof matchingLines>[1], string[]]>([
    ['nothing', {}, ['late', 'fee', 'euros']],
    ['an account', { accountId: 'clients' }, ['euros']],
    ['a currency', { currency: 'GBP' }, ['late', 'fee']],
    ['a type', { type: 'Fee' }, ['fee']],
    ['words in the description, whatever their case', { q: ' ACCOUNT fee ' }, ['fee']],
    ['words in the reference', { q: 'fee-2026' }, ['fee']],
    ['the UK day it starts on', { from: '2026-07-15', to: '2026-07-15' }, ['late']],
    ['the day it ends on, that day included', { to: '2026-07-13' }, ['euros']],
    ['several at once', { accountId: 'vendors', currency: 'GBP', type: 'Fee' }, ['fee']],
  ])('filtered by %s', (_by, filter, expected) => {
    // Act
    const matching = matchingLines(ledger, filter)

    // Assert
    expect(ids(matching)).toEqual(expected)
  })
})

describe('runningBalances (canvas TransactionsRunning: running balance after each line)', () => {
  const account = { id: 'vendors', balances: [{ currency: 'GBP' as const, amount: 100_00 }], transactions: 4 }

  it('ends on what the account holds now, each earlier line on what it held then', () => {
    // Arrange: the latest first, with lines of another account and currency among them.
    const ledger = [
      line('out', 'vendors', { amount: -30_00 }),
      line('elsewhere', 'clients', { amount: 999_00 }),
      line('euros', 'vendors', { amount: 999_00, currency: 'EUR' }),
      line('in', 'vendors', { amount: 50_00 }),
      line('first', 'vendors', { amount: 10_00 }),
    ]

    // Act
    const balances = runningBalances(ledger, account, 'GBP')

    // Assert
    expect([...balances]).toEqual([
      ['out', 100_00],
      ['in', 130_00],
      ['first', 80_00],
    ])
  })

  it('has none in a currency the account doesn’t hold', () => {
    // Act
    const balances = runningBalances([line('in', 'vendors')], { ...account, transactions: 1 }, 'USD')

    // Assert
    expect([...balances]).toEqual([])
  })

  it('has none while the account and the ledger are from different moments: they count different lines', () => {
    // Act: the account already holds a payment whose line hasn't arrived.
    const balances = runningBalances([line('in', 'vendors')], { ...account, transactions: 2 }, 'GBP')

    // Assert
    expect([...balances]).toEqual([])
  })
})

describe('inboundLine (spec: Simulate inbound payment)', () => {
  it.each([
    ['GBP' as const, 'Faster Payments'],
    ['EUR' as const, 'SEPA Credit Transfer'],
    ['USD' as const, 'SWIFT'],
  ])('is a payment in from the payer, %s by %s', (currency, rail) => {
    // Arrange
    const asked = { accountId: 'vendors', currency, amount: 12_500_00, payer: 'Northwind Traders' }

    // Act
    const inbound = inboundLine(asked, 'ent_acme', { id: 'INB-1', at: '2026-12-15T12:00:00Z' })

    // Assert
    expect(inbound).toMatchObject({
      accountId: 'vendors',
      type: 'Payment in',
      description: 'Northwind Traders',
      amount: 12_500_00,
      currency,
      inbound: { payer: 'Northwind Traders', rail },
    })
  })
})
