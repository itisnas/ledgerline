import { describe, expect, it } from 'vitest'
import type { PaymentEvent, PaymentStatus } from '@/contract'
import { singlePayment } from '@/test/payments'
import { paymentActions, stepsToCome } from './payment-progress'

const SARA = { id: 'u-sara', name: 'Sara Okafor' }
const PRIYA = { id: 'u-priya', name: 'Priya Shah' }

const APPROVED_BY_PRIYA: PaymentEvent = { type: 'approved', at: '2026-12-14T09:05:00Z', by: PRIYA }

/** A payment Sara made, at a status. */
const payment = (status: PaymentStatus, history: PaymentEvent[] = []) => ({
  ...singlePayment({ status, createdBy: SARA }),
  history,
})

describe('stepsToCome', () => {
  it.each<[PaymentStatus, string[]]>([
    ['draft', ['approved', 'processing', 'sent', 'completed']],
    ['awaiting_approval', ['processing', 'sent', 'completed']],
    ['scheduled', ['processing', 'sent', 'completed']],
    ['processing', ['sent', 'completed']],
    ['sent', ['completed']],
    ['completed', []],
    ['failed', []],
    ['cancelled', []],
  ])('a payment that is %s still has %j ahead of it', (status, steps) => {
    // Act
    const answer = stepsToCome(status)

    // Assert
    expect(answer).toEqual(steps)
  })
})

describe('paymentActions (spec: payment side sheet)', () => {
  it.each<[string, ReturnType<typeof payment>, string, string[]]>([
    ['approve or reject one someone else made', payment('awaiting_approval'), PRIYA.id, ['reject', 'approve']],
    ['not approve it twice', payment('awaiting_approval', [APPROVED_BY_PRIYA]), PRIYA.id, []],
    ['cancel their own, never approve it', payment('awaiting_approval'), SARA.id, ['cancel']],
    ['cancel their own while it is scheduled', payment('scheduled'), SARA.id, ['cancel']],
    ['not cancel someone else’s', payment('scheduled'), PRIYA.id, []],
    ['not cancel their own once it is processing', payment('processing'), SARA.id, []],
    ['download and repeat a completed one', payment('completed'), PRIYA.id, ['download', 'repeat']],
    ['repeat a failed one', payment('failed'), SARA.id, ['repeat']],
  ])('lets someone %s', (_, opened, userId, actions) => {
    // Act
    const answer = paymentActions(opened, userId)

    // Assert
    expect(answer).toEqual(actions)
  })
})
