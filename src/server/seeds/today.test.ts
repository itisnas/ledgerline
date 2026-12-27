import { describe, expect, it } from 'vitest'
import { anchoredToToday } from './today'

describe('anchoredToToday', () => {
  it('moves timestamps, documents’ dates and scheduled days by the days since the seed’s today, but not dates of birth', () => {
    // Arrange
    const seed = {
      dateOfBirth: '1979-03-22',
      proofOfAddress: { uploadedAt: '2026-11-18T15:00:00Z', datedOn: '2026-09-02' },
      scheduledFor: '2026-12-31',
    }

    // Act
    const moved = anchoredToToday(seed, new Date('2026-12-25T10:00:00Z'))

    // Assert
    expect(moved).toEqual({
      dateOfBirth: '1979-03-22',
      proofOfAddress: { uploadedAt: '2026-11-28T15:00:00.000Z', datedOn: '2026-09-12' },
      scheduledFor: '2027-01-10',
    })
  })
})
