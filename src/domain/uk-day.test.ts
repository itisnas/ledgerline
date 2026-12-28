import { describe, expect, it } from 'vitest'
import { ukDayBefore } from './uk-day'

describe('a UK day some days back', () => {
  it.each([
    ['in winter', '2026-12-15T12:00:00Z', '2026-11-15'],
    ['just after midnight, once the clocks went forward', '2026-04-09T23:30:00Z', '2026-03-11'],
    ['just before midnight, once the clocks went back', '2026-11-01T23:30:00Z', '2026-10-02'],
  ])('counts whole days %s', (_, now, expected) => {
    // Act
    const day = ukDayBefore(new Date(now), 30)

    // Assert
    expect(day).toBe(expected)
  })
})
