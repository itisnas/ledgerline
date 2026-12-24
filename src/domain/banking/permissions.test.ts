import { describe, expect, it } from 'vitest'
import { whyNot } from './permissions'

describe('whyNot', () => {
  it('says why a Viewer can’t pay or trade, and lets a Reviewer do both', () => {
    // Act
    const reasons = [
      whyNot('Viewer', 'make payments'),
      whyNot('Viewer', 'start trades'),
      whyNot('Reviewer', 'make payments'),
      whyNot('Reviewer', 'start trades'),
    ]

    // Assert
    expect(reasons).toEqual([
      'Your role (Viewer) can’t make payments.',
      'Your role (Viewer) can’t start trades.',
      undefined,
      undefined,
    ])
  })

  it('keeps sub-account requests to Administrators', () => {
    // Act
    const reasons = [whyNot('Administrator', 'request sub-accounts'), whyNot('Approver', 'request sub-accounts')]

    // Assert
    expect(reasons).toEqual([undefined, 'Your role (Approver) can’t request sub-accounts.'])
  })
})
