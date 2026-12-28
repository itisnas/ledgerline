import { describe, expect, it } from 'vitest'
import type { Account, Transaction } from '@/contract'
import { statementOf, statementsOf } from './statements'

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

const VENDORS: Pick<Account, 'id' | 'balances'> = {
  id: 'vendors',
  balances: [
    { currency: 'GBP', amount: 100_00, pending: 40_00 },
    { currency: 'EUR', amount: 5_00 },
  ],
}

const NOW = new Date('2026-12-15T12:00:00Z')

describe('statementsOf', () => {
  it('runs back from this month, not over yet, to the account’s first transaction, months with none included', () => {
    // Act
    const statements = statementsOf(LEDGER, 'vendors', NOW)

    // Assert
    expect(statements).toEqual([
      { month: '2026-12', complete: false },
      { month: '2026-11', complete: true },
      { month: '2026-10', complete: true },
      { month: '2026-09', complete: true },
    ])
  })

  it('crosses the year', () => {
    // Act
    const statements = statementsOf(LEDGER, 'clients', new Date('2027-01-31T12:00:00Z'))

    // Assert
    expect(statements.map(({ month }) => month)).toEqual(['2027-01', '2026-12', '2026-11'])
  })

  it('is this month alone for an account with no transactions', () => {
    // Act
    const statements = statementsOf(LEDGER, 'savings', NOW)

    // Assert
    expect(statements).toEqual([{ month: '2026-12', complete: false }])
  })

  it('goes by the month in the UK', () => {
    // Act: 23:30 UTC on 30 June is already July in the UK.
    const statements = statementsOf([], 'vendors', new Date('2026-06-30T23:30:00Z'))

    // Assert
    expect(statements.map(({ month }) => month)).toEqual(['2026-07'])
  })
})

describe('statementOf (spec: Download statement)', () => {
  it('has the month’s lines, the oldest first, between what the account held before and after them', () => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, '2026-11', NOW)

    // Assert: 100.00 now, less December's 7.00.
    const [pounds] = statement?.currencies ?? []
    expect(statement).toMatchObject({ month: '2026-11', complete: true })
    expect(pounds).toMatchObject({ currency: 'GBP', opening: 73_00, closing: 93_00 })
    expect(pounds.lines.map(({ id, balanceAfter }) => [id, balanceAfter])).toEqual([
      ['early november', 123_00],
      ['late november', 93_00],
    ])
  })

  it('opens and closes on the same balance in a currency that didn’t move', () => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, '2026-10', NOW)

    // Assert
    expect(statement?.currencies).toEqual([
      { currency: 'GBP', opening: 73_00, lines: [], closing: 73_00 },
      { currency: 'EUR', opening: 5_00, lines: [], closing: 5_00 },
    ])
  })

  it('closes this month on what is available now: pending payments haven’t left yet', () => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, '2026-12', NOW)

    // Assert
    expect(statement?.complete).toBe(false)
    expect(statement?.currencies[0].closing).toBe(100_00)
  })

  it('puts a line in its UK month', () => {
    // Arrange: 23:30 UTC on 30 June is already July in the UK.
    const ledger = [line('late', '2026-06-30T23:30:00Z', 10_00)]

    // Act
    const statement = statementOf(ledger, VENDORS, '2026-07', NOW)

    // Assert
    expect(statement?.currencies[0].lines.map(({ id }) => id)).toEqual(['late'])
  })

  it('leaves out who paid in: a statement prints the payer’s name, never their bank details', () => {
    // Arrange
    const inbound = {
      payer: 'Hollis Retail plc',
      payerIban: 'GB74 NRTH 2045 7741 2398 76',
      payerBank: 'Northbank plc',
      rail: 'Faster Payments' as const,
    }

    // Act
    const statement = statementOf([line('in', '2026-12-02T09:00:00Z', 7_00, { inbound })], VENDORS, '2026-12', NOW)

    // Assert
    expect(statement?.currencies[0].lines[0]).not.toHaveProperty('inbound')
  })

  it.each([
    ['before its first transaction', '2026-08'],
    ['still to come', '2027-01'],
    ['that isn’t one', 'december'],
  ])('has none for a month %s', (_, month) => {
    // Act
    const statement = statementOf(LEDGER, VENDORS, month, NOW)

    // Assert
    expect(statement).toBeUndefined()
  })
})
