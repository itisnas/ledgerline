import { describe, expect, it } from 'vitest'
import type { PaymentStatus } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import { paymentCounts } from './payments'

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
