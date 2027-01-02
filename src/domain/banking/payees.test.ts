import { describe, expect, it } from 'vitest'
import type { PaymentEventType, PaymentStatus } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import {
  deleteIsBlocked,
  matchingPayees,
  payeeListing,
  payeeSummary,
  type PayeeFilter,
  type SavedPayee,
} from './payees'

const savedPayee = (about: Partial<SavedPayee> = {}): SavedPayee => ({
  id: 'northwind',
  entityId: 'acme',
  name: 'Northwind Traders Ltd',
  type: 'business',
  country: 'GB',
  currency: 'GBP',
  account: '20-45-77 41239876',
  ...about,
})

/** A payment to Northwind inside a batch. */
const LINE = {
  payeeId: 'northwind',
  payee: 'Northwind Traders Ltd',
  payeeAccount: '20-45-77 41239876',
  city: 'Manchester',
  country: 'GB',
  fromCurrency: 'GBP',
  amount: 90_00,
  currency: 'GBP',
  reference: 'NW-1',
} as const

/** A payment to Northwind in a status, with when each thing happened to it. */
const paid = (id: string, status: PaymentStatus, events: [PaymentEventType, string][] = []) => ({
  ...singlePayment({ id, payeeId: 'northwind', status }),
  history: events.map(([type, at]) => ({ type, at })),
})

describe('payeeListing (canvas Payees)', () => {
  it.each([
    ['a UK account', '20-45-77 41239876', '20-45-77 ••••9876'],
    ['an IBAN', 'DE89 3704 0044 0532 0130 00', 'DE89 ••••3000'],
    ['an IBAN whose last group is short', 'FR76 3000 6000 0112 3456 7890 189', 'FR76 ••••0189'],
    ['an account number', '8830215567', '••••5567'],
    ['an account number in groups', '0721 3390 4418', '••••4418'],
  ])('masks %s', (_, account, masked) => {
    // Act
    const listing = payeeListing(savedPayee({ account }), [])

    // Assert
    expect(listing.account).toBe(masked)
  })

  it('counts every payment that names the payee, each one in a batch too, and no one else’s', () => {
    // Arrange
    const payments = [
      paid('PAY-1', 'draft'),
      { ...bulkPayment({ payments: [LINE, LINE, { ...LINE, payeeId: 'halden' }] }), history: [] },
      // The same name, typed rather than picked.
      { ...singlePayment({ id: 'PAY-2' }), history: [] },
    ]

    // Act
    const listing = payeeListing(savedPayee(), payments)

    // Assert
    expect(listing.payments).toBe(3)
  })

  it('was last paid when money last left for it, which one that came back doesn’t count as', () => {
    // Arrange
    const payments = [
      paid('PAY-1', 'completed', [
        ['sent', '2026-12-01T11:00:00Z'],
        ['completed', '2026-12-05T11:00:00Z'],
      ]),
      paid('PAY-2', 'sent', [['sent', '2026-12-03T11:00:00Z']]),
      paid('PAY-3', 'failed', [
        ['sent', '2026-12-04T11:00:00Z'],
        ['failed', '2026-12-06T11:00:00Z'],
      ]),
    ]

    // Act
    const listing = payeeListing(savedPayee(), payments)

    // Assert
    expect(listing.lastPaidAt).toBe('2026-12-03T11:00:00Z')
  })

  it.each<[PaymentStatus, boolean]>([
    ['draft', false],
    ['awaiting_approval', true],
    ['approved', true],
    ['scheduled', true],
    ['processing', true],
    ['sent', false],
    ['completed', false],
    ['failed', false],
    ['rejected', false],
    ['cancelled', false],
  ])('has an open payment while one is %s: %s', (status, open) => {
    // Act
    const listing = payeeListing(savedPayee(), [paid('PAY-1', status)])

    // Assert
    expect(listing.openPayments).toEqual(open ? [{ id: 'PAY-1', status, amount: 12_500_00, currency: 'GBP' }] : [])
  })

  it('names the batch an open payment is in, and what the payee gets from it', () => {
    // Arrange
    const batch = { ...bulkPayment({ payments: [LINE] }), history: [] }

    // Act
    const listing = payeeListing(savedPayee(), [batch])

    // Assert
    expect(listing.openPayments).toEqual([
      { id: 'BATCH-1', status: 'awaiting_approval', amount: 90_00, currency: 'GBP' },
    ])
  })
})

describe('deleteIsBlocked (spec: Payees)', () => {
  const batch = { ...bulkPayment({ payments: [LINE] }), history: [] }

  it.each([
    ['a payment awaiting approval', [paid('PAY-1', 'awaiting_approval')]],
    ['an approved payment', [paid('PAY-1', 'approved')]],
    ['a scheduled payment', [paid('PAY-1', 'scheduled')]],
    ['a payment being processed', [paid('PAY-1', 'processing')]],
    ['a payment in an open batch', [batch]],
    ['an open payment among finished ones', [paid('PAY-1', 'completed'), paid('PAY-2', 'scheduled')]],
  ])('is, by %s', (_, payments) => {
    // Act
    const blocked = deleteIsBlocked(savedPayee(), payments)

    // Assert
    expect(blocked).toBe(true)
  })

  it.each([
    ['every payment to it is a draft or finished', savedPayee(), [paid('PAY-1', 'draft'), paid('PAY-2', 'sent')]],
    ['the open payments are to someone else', savedPayee({ id: 'halden' }), [paid('PAY-1', 'scheduled'), batch]],
    ['it is deleted already', savedPayee({ deleted: true }), [paid('PAY-1', 'scheduled')]],
  ])('isn’t when %s', (_, payee, payments) => {
    // Act
    const blocked = deleteIsBlocked(payee, payments)

    // Assert
    expect(blocked).toBe(false)
  })
})

describe('matchingPayees', () => {
  const northwind = savedPayee()
  const corvo = savedPayee({ id: 'corvo', name: 'Corvo Logistics GmbH', country: 'DE', currency: 'EUR' })
  const atelier = savedPayee({ id: 'atelier', name: 'Atelier Rivière SARL', country: 'FR', currency: 'EUR' })

  it.each<[string, PayeeFilter, SavedPayee[]]>([
    ['nothing chosen, by name', {}, [atelier, corvo, northwind]],
    ['part of a name, whatever the case, spaces around it ignored', { q: ' LOGIS ' }, [corvo]],
    ['a country', { country: 'FR' }, [atelier]],
    ['a currency', { currency: 'EUR' }, [atelier, corvo]],
    ['everything at once', { q: 'corvo', country: 'DE', currency: 'GBP' }, []],
  ])('keeps the payees with %s', (_, filter, kept) => {
    // Act
    const found = matchingPayees([northwind, corvo, atelier], filter)

    // Assert
    expect(found).toEqual(kept)
  })

  it('counts them, and names each country and currency once', () => {
    // Act
    const summary = payeeSummary([northwind, corvo, atelier])

    // Assert
    expect(summary).toEqual({ total: 3, countries: ['GB', 'DE', 'FR'], currencies: ['GBP', 'EUR'] })
  })
})
