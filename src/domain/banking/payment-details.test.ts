import { describe, expect, it } from 'vitest'
import type { Currency, PaymentEvent } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import { railOf, valueDateOf } from './payment-details'

describe('railOf (spec: rails)', () => {
  it.each<[Currency, string, string]>([
    ['GBP', 'GB', 'faster_payments'],
    ['EUR', 'DE', 'sepa_credit_transfer'],
    // In SEPA, though neither is in the EU.
    ['EUR', 'GB', 'sepa_credit_transfer'],
    ['EUR', 'CH', 'sepa_credit_transfer'],
    ['EUR', 'US', 'swift'],
    ['GBP', 'DE', 'swift'],
    ['SEK', 'SE', 'swift'],
    ['USD', 'GB', 'swift'],
  ])('sends %s to %s by %s', (currency, country, expected) => {
    // Act
    const rail = railOf({ currency, country })

    // Assert
    expect(rail).toBe(expected)
  })
})

describe('valueDateOf', () => {
  const CREATED_AT = '2026-12-09T11:30:00Z'
  const created: PaymentEvent = { type: 'created', at: CREATED_AT }
  const sent: PaymentEvent = { type: 'sent', at: '2026-12-10T14:10:00Z' }
  const completed: PaymentEvent = { type: 'completed', at: '2026-12-11T09:26:00Z' }

  const single = singlePayment({ createdAt: CREATED_AT })
  const scheduled = singlePayment({ createdAt: CREATED_AT, scheduledFor: '2026-12-31' })
  const batch = bulkPayment({ createdAt: CREATED_AT })

  it.each([
    ['the day it is scheduled for', { ...scheduled, history: [created] }, '2026-12-31'],
    ['the day it was sent, not the day it arrived', { ...single, history: [created, sent, completed] }, '2026-12-10'],
    ['the day it was created, until it is sent', { ...single, history: [created] }, '2026-12-09'],
    ['a batch’s creation too', { ...batch, history: [created] }, '2026-12-09'],
  ])('is %s', (_, payment, expected) => {
    // Act
    const day = valueDateOf(payment)

    // Assert
    expect(day).toBe(expected)
  })

  it('is the day in the UK, where late on a summer evening is already tomorrow', () => {
    // Arrange
    const late = singlePayment({ createdAt: '2026-07-01T23:30:00Z' })

    // Act
    const day = valueDateOf({ ...late, history: [] })

    // Assert
    expect(day).toBe('2026-07-02')
  })
})
