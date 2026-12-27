import { describe, expect, it } from 'vitest'
import { bulkPayment, singlePayment } from '@/test/payments'
import { awaitingApproval } from './approvals'

const PAYMENTS = [
  singlePayment(),
  singlePayment(),
  singlePayment({ createdBy: 'Andrew Mensah' }),
  singlePayment({ status: 'Completed' }),
  bulkPayment(),
  bulkPayment({ status: 'Completed' }),
]

describe('awaitingApproval (spec: approvals)', () => {
  it('counts the payments and the bulk batches waiting, for someone who can approve them', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Approver', name: 'Priya Shah' })

    // Assert
    expect(waiting).toEqual({ payments: 3, batches: 1 })
  })

  it('leaves out what they created, which someone else must approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Administrator', name: 'Andrew Mensah' })

    // Assert
    expect(waiting).toEqual({ payments: 2, batches: 1 })
  })

  it('counts nothing for a role that can’t approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { role: 'Viewer', name: 'Lena Fischer' })

    // Assert
    expect(waiting).toEqual({ payments: 0, batches: 0 })
  })
})
