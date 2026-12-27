import { describe, expect, it } from 'vitest'
import type { VirtualIbanRequest } from '@/contract'
import { inReview, newRequest } from './requests'

const MADE = {
  id: 'viban-1',
  entityId: 'ent_acme0001',
  requestedBy: 'Andrew Mensah',
  requestedAt: '2026-12-24T09:00:00Z',
}

describe('requests to compliance (spec: lifecycles)', () => {
  it('starts a request as Pending, with compliance', () => {
    // Act
    const request = newRequest({ name: 'Payroll', purpose: 'Paying staff salaries', currency: 'GBP' }, MADE)

    // Assert
    expect(request).toEqual({
      ...MADE,
      name: 'Payroll',
      purpose: 'Paying staff salaries',
      currency: 'GBP',
      status: 'Pending',
    })
    expect(inReview(request)).toBe(true)
  })

  it.each(['Active', 'Rejected'] as const)('is out of review once %s', (status) => {
    // Arrange
    const decided: VirtualIbanRequest = {
      ...MADE,
      name: 'Payroll',
      purpose: 'Something else',
      currency: 'EUR',
      status,
    }

    // Act
    const reviewing = inReview(decided)

    // Assert
    expect(reviewing).toBe(false)
  })
})
