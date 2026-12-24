import { describe, expect, it } from 'vitest'
import { inReview, newIbanRequest } from './iban-requests'

const MADE = {
  id: 'viban-1',
  entityId: 'ent_acme0001',
  requestedBy: 'Andrew Mensah',
  requestedAt: '2026-12-24T09:00:00Z',
}

describe('virtual IBAN requests (spec: lifecycles)', () => {
  it('starts a request as Pending, with compliance', () => {
    // Act
    const request = newIbanRequest({ name: 'Payroll', purpose: 'Paying staff salaries', currency: 'GBP' }, MADE)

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
    const decided = { ...newIbanRequest({ name: 'Payroll', purpose: 'Something else', currency: 'EUR' }, MADE), status }

    // Act
    const reviewing = inReview(decided)

    // Assert
    expect(reviewing).toBe(false)
  })
})
