import { describe, expect, it } from 'vitest'
import { bulkPayment, singlePayment } from '@/test/payments'
import { awaitingApproval } from './approvals'

const PAYMENTS = [
  singlePayment(),
  singlePayment(),
  singlePayment({ createdBy: { id: 'u-andrew', name: 'Andrew Mensah' } }),
  singlePayment({ status: 'completed' }),
  bulkPayment(),
  bulkPayment({ status: 'completed' }),
]

describe('awaitingApproval (spec: approvals)', () => {
  it('counts the payments and the bulk batches waiting, for someone who can approve them', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Approver', id: 'u-priya' })

    // Assert
    expect(waiting).toEqual({ payments: 3, batches: 1 })
  })

  it('leaves out what they created, which someone else must approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Administrator', id: 'u-andrew' })

    // Assert
    expect(waiting).toEqual({ payments: 2, batches: 1 })
  })

  it('counts nothing for a role that can’t approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Viewer', id: 'u-lena' })

    // Assert
    expect(waiting).toEqual({ payments: 0, batches: 0 })
  })
})
