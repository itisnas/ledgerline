import { describe, expect, it } from 'vitest'
import type { Currency, Payment, PaymentSort, PaymentStatus } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import {
  currenciesPaidIn,
  matchingPayments,
  otherTotals,
  payeeCount,
  paymentCounts,
  sortedPayments,
  type PaymentFilter,
} from './payments'

const inStatus = (status: PaymentStatus) => singlePayment({ status })

describe('paymentCounts (canvas Payments: the tabs)', () => {
  it('counts every payment, and those each tab shows, a bulk batch as one', () => {
    // Arrange
    const payments = [
      inStatus('awaiting_approval'),
      bulkPayment({ status: 'awaiting_approval' }),
      inStatus('scheduled'),
      inStatus('draft'),
      inStatus('draft'),
      inStatus('failed'),
      inStatus('completed'),
    ]

    // Act
    const counts = paymentCounts(payments)

    // Assert
    expect(counts).toEqual({ all: 7, awaitingApproval: 2, scheduled: 1, drafts: 2, failed: 1 })
  })
})

describe('what a bulk batch comes to (canvas Payments: BATCH-2207)', () => {
  const paidTo = (payee: string, currency: Currency, amount: number) => ({
    payee,
    payeeAccount: '20-00-00 12345678',
    city: 'Leeds',
    country: 'GB',
    fromCurrency: currency,
    amount,
    currency,
    reference: 'DEC',
  })

  const batch = bulkPayment({
    currency: 'GBP',
    payments: [
      paidTo('Oakfield Catering', 'GBP', 100_00),
      paidTo('Viera Atelier SL', 'EUR', 20_00),
      paidTo('Juniper Freight Inc', 'USD', 5_00),
      paidTo('Viera Atelier SL', 'EUR', 30_00),
    ],
  })

  it('adds up each currency but its main one, in the order they come', () => {
    // Act
    const totals = otherTotals(batch)

    // Assert
    expect(totals).toEqual([
      { currency: 'EUR', amount: 50_00 },
      { currency: 'USD', amount: 5_00 },
    ])
  })

  it('counts a payee paid twice once', () => {
    // Act
    const payees = payeeCount(batch)

    // Assert
    expect(payees).toBe(3)
  })

  it('names every currency payments pay in once, those inside a batch too', () => {
    // Act
    const currencies = currenciesPaidIn([singlePayment({ currency: 'EUR' }), batch])

    // Assert
    expect(currencies).toEqual(['EUR', 'GBP', 'USD'])
  })
})

describe('matchingPayments (spec: Payments, the filters)', () => {
  const northwind = singlePayment({ id: 'PAY-1', createdAt: '2026-12-14T08:22:00Z' })
  const yen = singlePayment({
    id: 'PAY-2',
    payee: 'Kyoto Paper KK',
    reference: 'KP-77',
    accountId: 'clients',
    status: 'failed',
    amount: 9_000,
    currency: 'JPY',
    // Just after midnight in the UK, still the day before in UTC.
    createdAt: '2026-06-30T23:30:00Z',
  })
  const batch = bulkPayment({
    reference: 'DEC-SUPPLIERS',
    accountId: 'payroll',
    status: 'draft',
    amount: 100_00,
    createdAt: '2026-12-01T12:00:00Z',
    payments: [
      {
        payee: 'Viera Atelier SL',
        payeeAccount: 'ES91 2100 0418 4502 0005 1332',
        city: 'Valencia',
        country: 'ES',
        fromCurrency: 'EUR',
        amount: 20_00,
        currency: 'EUR',
        reference: 'VA-0931',
      },
    ],
  })
  const all = [northwind, yen, batch]

  it.each<[string, PaymentFilter, Payment[]]>([
    ['nothing chosen', {}, all],
    ['an ID, whatever the case', { q: 'pay-2' }, [yen]],
    ['a payee, spaces around it ignored', { q: ' northwind ' }, [northwind]],
    ['a reference', { q: 'KP-77' }, [yen]],
    ['someone a batch pays', { q: 'viera' }, [batch]],
    ['a reference inside a batch', { q: 'VA-0931' }, [batch]],
    ['a status', { status: 'failed' }, [yen]],
    ['an account', { accountId: 'clients' }, [yen]],
    ['a currency', { currency: 'JPY' }, [yen]],
    ['a currency a batch pays in beside its main one', { currency: 'EUR' }, [batch]],
    ['a first UK day, included', { from: '2026-12-14' }, [northwind]],
    ['a last UK day, included', { to: '2026-07-01' }, [yen]],
    ['a last UK day, the one before', { to: '2026-06-30' }, []],
    ['a least amount, in whole units of any currency', { min: 9_000 }, [northwind, yen]],
    ['a most amount, included', { max: 100 }, [batch]],
    ['an amount in the currency chosen', { currency: 'EUR', min: 21 }, []],
    ['everything at once', { q: 'northwind', status: 'awaiting_approval', currency: 'GBP', min: 1 }, [northwind]],
  ])('keeps the payments with %s', (_, filter, kept) => {
    // Act
    const matching = matchingPayments(all, filter)

    // Assert
    expect(matching).toEqual(kept)
  })
})

describe('sortedPayments (spec: Payments, sortable on ID, amount, status and created)', () => {
  const nine = singlePayment({
    id: 'PAY-9',
    status: 'sent',
    amount: 9_000,
    currency: 'JPY',
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-04T10:00:00Z',
  })
  const ten = singlePayment({
    id: 'PAY-10',
    status: 'draft',
    amount: 1_200_25,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-06T10:00:00Z',
  })
  const eleven = singlePayment({
    id: 'PAY-11',
    status: 'draft',
    amount: 1_200_50,
    createdAt: '2026-12-02T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
  })

  it.each<[string, PaymentSort, Payment[]]>([
    ['the last updated first', '-updatedAt', [ten, eleven, nine]],
    ['the first created first', 'createdAt', [ten, eleven, nine]],
    ['the number in an ID', 'id', [nine, ten, eleven]],
    ['whole units, whatever the currency', '-amount', [nine, eleven, ten]],
    ['status, two alike by ID', 'status', [ten, eleven, nine]],
    ['status backwards, two alike by ID the same way', '-status', [nine, ten, eleven]],
  ])('sorts by %s', (_, sort, expected) => {
    // Act
    const sorted = sortedPayments([eleven, nine, ten], sort)

    // Assert
    expect(sorted.map(({ id }) => id)).toEqual(expected.map(({ id }) => id))
  })
})
