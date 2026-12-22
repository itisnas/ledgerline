import { describe, expect, it } from 'vitest'
import { workingDaysSince } from './working-days'

describe('workingDaysSince', () => {
  it('counts weekdays only', () => {
    // Act: Thursday 10 December to Monday 21 December 2026 has two weekends in between.
    const days = workingDaysSince('2026-12-10T09:15:00Z', new Date('2026-12-21T10:00:00Z'))

    // Assert
    expect(days).toBe(7)
  })

  it('is 0 on the same day', () => {
    // Act
    const days = workingDaysSince('2026-12-14T09:00:00Z', new Date('2026-12-14T17:00:00Z'))

    // Assert
    expect(days).toBe(0)
  })
})

describe('workingDaysSince, in UK time', () => {
  it('counts by the UK date, so 23:30 UTC in summer is already the next day', () => {
    // Act: 23:30 UTC on Wednesday 10 June is 00:30 on Thursday 11 June in London.
    const days = workingDaysSince('2026-06-10T23:30:00Z', new Date('2026-06-11T10:00:00Z'))

    // Assert
    expect(days).toBe(0)
  })
})
