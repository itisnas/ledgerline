import { describe, expect, it } from 'vitest'
import type { Transaction } from '@/contract'
import { ledgerOf } from './ledger'

const line = (id: string, accountId: string): Transaction => ({
  id,
  entityId: 'ent_acme',
  accountId,
  at: '2026-12-14T08:05:00Z',
  description: 'Hollis Retail plc',
  type: 'Payment in',
  reference: 'HR-PO-5521',
  amount: 62_400_00,
  currency: 'GBP',
})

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
