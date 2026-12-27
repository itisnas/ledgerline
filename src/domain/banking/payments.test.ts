import { describe, expect, it } from 'vitest'
import type { Currency, PaymentStatus } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import { inTab, otherTotals, payeeCount, paymentCounts } from './payments'

const inStatus = (status: PaymentStatus) => singlePayment({ status })

describe('paymentCounts (canvas Payments: the tabs)', () => {
  it('counts every payment, and those each tab shows, a bulk batch as one', () => {
    // Arrange
    const payments = [
      inStatus('Awaiting approval'),
      bulkPayment({ status: 'Awaiting approval' }),
      inStatus('Scheduled'),
      inStatus('Draft'),
      inStatus('Draft'),
      inStatus('Failed'),
      inStatus('Completed'),
    ]

    // Act
    const counts = paymentCounts(payments)

    // Assert
    expect(counts).toEqual({ all: 7, awaitingApproval: 2, scheduled: 1, drafts: 2, failed: 1 })
  })
})

describe('inTab', () => {
  it('shows every payment under All, and under the rest only its own status', () => {
    // Arrange
    const draft = inStatus('Draft')

    // Act
    const tabs = (['all', 'awaitingApproval', 'scheduled', 'drafts', 'failed'] as const).filter((tab) =>
      inTab(tab, draft),
    )

    // Assert
    expect(tabs).toEqual(['all', 'drafts'])
  })
})

describe('what a bulk batch comes to (canvas Payments: BATCH-2207)', () => {
  const paidTo = (payee: string, currency: Currency, amount: number) => ({
    payee,
    payeeAccount: '20-00-00 12345678',
    city: 'Leeds',
    country: 'UK',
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
})
