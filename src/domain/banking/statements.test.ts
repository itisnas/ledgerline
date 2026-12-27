import { describe, expect, it } from 'vitest'
import type { Transaction } from '@/contract'
import type { LedgerAccount } from './ledger'
import { statementMonths, statementOf } from './statements'

const line = (id: string, at: string, amount: number, changes: Partial<Transaction> = {}): Transaction => ({
  id,
  entityId: 'ent_acme',
  accountId: 'vendors',
  at,
  description: 'Hollis Retail plc',
  type: 'Payment in',
  reference: 'HR-PO-5521',
  amount,
  currency: 'GBP',
  ...changes,
})

// The latest first, as the ledger has them, with another account's and another currency's among them.
const LEDGER = [
  line('december', '2026-12-02T09:00:00Z', 7_00),
  line('late november', '2026-11-20T09:00:00Z', -30_00),
  line('elsewhere', '2026-11-15T09:00:00Z', 999_00, { accountId: 'clients' }),
  line('early november', '2026-11-03T09:00:00Z', 50_00),
  line('september', '2026-09-30T09:00:00Z', 20_00),
  line('euros', '2026-09-10T09:00:00Z', 5_00, { currency: 'EUR' }),
]

const VENDORS: LedgerAccount = {
  id: 'vendors',
  balances: [
    { currency: 'GBP', amount: 100_00, pending: 40_00 },
    { currency: 'EUR', amount: 5_00 },
  ],
  transactions: 5,
}

describe('statementMonths', () => {
  it('runs back from this month to the account’s first transaction, months with none included', () => {
    // Act
    const months = statementMonths(LEDGER, 'vendors', new Date('2026-12-15T12:00:00Z'))

    // Assert
    expect(months).toEqual(['2026-12', '2026-11', '2026-10', '2026-09'])
  })

  it('crosses the year', () => {
    // Act
    const months = statementMonths(LEDGER, 'clients', new Date('2027-01-31T12:00:00Z'))

    // Assert
    expect(months).toEqual(['2027-01', '2026-12', '2026-11'])
  })

  it('is this month alone for an account with no transactions', () => {
    // Act
    const months = statementMonths(LEDGER, 'savings', new Date('2026-12-15T12:00:00Z'))

    // Assert
    expect(months).toEqual(['2026-12'])
  })

  it('goes by the month in the UK', () => {
    // Act: 23:30 UTC on 30 June is already July in the UK.
    const months = statementMonths([], 'vendors', new Date('2026-06-30T23:30:00Z'))

    // Assert
    expect(months).toEqual(['2026-07'])
  })
})

describe('statementOf (spec: Download statement)', () => {
  it('has the month’s lines, the oldest first, between what the account held before and after them', () => {
    // Act
    const [pounds] = statementOf(LEDGER, VENDORS, '2026-11') ?? []

    // Assert: 100.00 now, less December's 7.00.
    expect(pounds).toMatchObject({ currency: 'GBP', opening: 73_00, closing: 93_00 })
    expect(pounds.lines.map(({ id, balance }) => [id, balance])).toEqual([
      ['early november', 123_00],
      ['late november', 93_00],
    ])
  })

  it('opens and closes on the same balance in a currency that didn’t move', () => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, '2026-10')

    // Assert
    expect(statement).toEqual([
      { currency: 'GBP', opening: 73_00, lines: [], closing: 73_00 },
      { currency: 'EUR', opening: 5_00, lines: [], closing: 5_00 },
    ])
  })

  it('closes this month on what is available now: pending payments haven’t left yet', () => {
    // Act
    const [pounds] = statementOf(LEDGER, VENDORS, '2026-12') ?? []

    // Assert
    expect(pounds.closing).toBe(100_00)
  })

  it('puts a line in its UK month', () => {
    // Arrange: 23:30 UTC on 30 June is already July in the UK.
    const ledger = [line('late', '2026-06-30T23:30:00Z', 10_00)]

    // Act
    const [pounds] = statementOf(ledger, { ...VENDORS, transactions: 1 }, '2026-07') ?? []

    // Assert
    expect(pounds.lines.map(({ id }) => id)).toEqual(['late'])
  })

  it('is in one currency when asked', () => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, '2026-09', 'EUR')

    // Assert
    expect(statement).toMatchObject([{ currency: 'EUR', opening: 0, closing: 5_00 }])
  })

  it('has none while the account and the ledger are from different moments', () => {
    // Act: the account already holds a payment whose line hasn't arrived.
    const statement = statementOf(LEDGER, { ...VENDORS, transactions: 6 }, '2026-11')

    // Assert
    expect(statement).toBeUndefined()
  })
})
