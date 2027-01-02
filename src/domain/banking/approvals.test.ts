import { describe, expect, it } from 'vitest'
import type { Payment, PaymentEvent } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import { approvalsNeeded, approversLeft, awaitingApproval, type Approver } from './approvals'

const ANDREW: Approver = { id: 'u-andrew', name: 'Andrew Mensah', role: 'administrator', approvalLimit: 250_000_00 }
const PRIYA: Approver = { id: 'u-priya', name: 'Priya Shah', role: 'approver', approvalLimit: 75_000_00 }
const TOM: Approver = { id: 'u-tom', name: 'Tom Ellis', role: 'approver', approvalLimit: 25_000_00 }
const SARA: Approver = { id: 'u-sara', name: 'Sara Okafor', role: 'reviewer' }

const TEAM = [ANDREW, PRIYA, TOM, SARA]

const approvedBy = ({ id, name }: Approver): PaymentEvent => ({
  type: 'approved',
  at: '2026-12-14T09:05:00Z',
  by: { id, name },
})

const withHistory = <Kind extends Payment>(payment: Kind, history: PaymentEvent[] = []) => ({ ...payment, history })

const idsLeft = (payment: ReturnType<typeof singlePayment>, history?: PaymentEvent[]) =>
  approversLeft(withHistory(payment, history), TEAM).map(({ id }) => id)

const PAYMENTS = [
  singlePayment(),
  singlePayment(),
  singlePayment({ createdBy: { id: 'u-andrew', name: 'Andrew Mensah' } }),
  singlePayment({ status: 'completed' }),
  bulkPayment(),
  bulkPayment({ status: 'completed' }),
].map((payment) => withHistory(payment))

/** A batch of 9,000.00 GBP, and the euros given. */
const batchWithEuros = (amount: number) =>
  bulkPayment({
    amount: 9_000_00,
    payments: [
      { ...singlePayment(), amount: 9_000_00 },
      { ...singlePayment(), amount, currency: 'EUR' },
    ],
  })

describe('approvalsNeeded (spec: approval rules)', () => {
  it.each([
    ['10,000.00 GBP', singlePayment({ amount: 10_000_00 }), 1],
    ['a penny more', singlePayment({ amount: 10_000_01 }), 2],
    ['11,000.00 EUR, worth less than 10,000 in pounds', singlePayment({ amount: 11_000_00, currency: 'EUR' }), 1],
    ['12,000.00 EUR, worth more', singlePayment({ amount: 12_000_00, currency: 'EUR' }), 2],
    ['a batch that stays under with its euros', batchWithEuros(1_000_00), 1],
    ['a batch its euros take over', batchWithEuros(2_000_00), 2],
  ])('asks for the right number for %s', (_, payment, needed) => {
    // Act
    const answer = approvalsNeeded(payment)

    // Assert
    expect(answer).toBe(needed)
  })
})

describe('approversLeft (spec: approval rules)', () => {
  it('names everyone whose role and limit allow it, but not whoever created it', () => {
    // Act
    const left = idsLeft(singlePayment({ createdBy: ANDREW }))

    // Assert
    expect(left).toEqual(['u-priya', 'u-tom'])
  })

  it('leaves out whoever approved it already', () => {
    // Act
    const left = idsLeft(singlePayment(), [approvedBy(PRIYA)])

    // Assert
    expect(left).toEqual(['u-andrew', 'u-tom'])
  })

  it.each([
    ['at Tom’s limit', 25_000_00, ['u-andrew', 'u-priya', 'u-tom']],
    ['a penny over it', 25_000_01, ['u-andrew', 'u-priya']],
  ])('holds each to their own limit: %s', (_, amount, expected) => {
    // Act
    const left = idsLeft(singlePayment({ amount }))

    // Assert
    expect(left).toEqual(expected)
  })

  it('names nobody once it no longer waits for approval', () => {
    // Act
    const left = idsLeft(singlePayment({ status: 'rejected' }))

    // Assert
    expect(left).toEqual([])
  })
})

describe('awaitingApproval (spec: approvals)', () => {
  it('counts the payments and the bulk batches waiting, for someone who can approve them', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, PRIYA)

    // Assert
    expect(waiting).toEqual({ payments: 3, batches: 1 })
  })

  it('leaves out what they created, which someone else must approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, ANDREW)

    // Assert
    expect(waiting).toEqual({ payments: 2, batches: 1 })
  })

  it('leaves out what they approved already, and what is above their limit', () => {
    // Arrange
    const payments = [
      withHistory(singlePayment(), [approvedBy(TOM)]),
      withHistory(singlePayment({ amount: 30_000_00 })),
      withHistory(singlePayment()),
    ]

    // Act
    const waiting = awaitingApproval(payments, TOM)

    // Assert
    expect(waiting).toEqual({ payments: 1, batches: 0 })
  })

  it('counts nothing for a role that can’t approve', () => {
    // Act
    const waiting = awaitingApproval(PAYMENTS, { ...PRIYA, role: 'viewer' })

    // Assert
    expect(waiting).toEqual({ payments: 0, batches: 0 })
  })
})
