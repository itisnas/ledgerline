import { describe, expect, it } from 'vitest'
import type { Payment, PaymentKind, PaymentStatus } from '@/contract'
import { awaitingApproval } from './approvals'

const payment = (id: string, status: PaymentStatus, kind: PaymentKind = 'Single'): Payment => ({
  id,
  entityId: 'acme',
  kind,
  payee: 'Northwind Traders Ltd',
  status,
  amount: 12_500_00,
  currency: 'GBP',
  updatedAt: '2026-12-14T08:22:00Z',
})

const PAYMENTS = [
  payment('PAY-1', 'Awaiting approval'),
  payment('PAY-2', 'Awaiting approval'),
  payment('PAY-3', 'Completed'),
  payment('BATCH-1', 'Awaiting approval', 'Bulk'),
  payment('BATCH-2', 'Completed', 'Bulk'),
]

describe('awaitingApproval (spec: approvals)', () => {
  it('counts the payments and the bulk batches waiting, for someone who can approve them', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, 'Approver')

    // Assert
    expect(waiting).toEqual({ payments: 2, batches: 1 })
  })

  it('counts nothing for a role that can’t approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, 'Viewer')

    // Assert
    expect(waiting).toEqual({ payments: 0, batches: 0 })
  })
})
