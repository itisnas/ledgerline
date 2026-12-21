import { describe, expect, it } from 'vitest'
import { formatDate } from './format'

describe('formatDate', () => {
  it('shows the UK date, wherever the viewer is', () => {
    // Act: 23:30 in London is already the next day in Singapore.
    const shown = formatDate('2026-12-13T23:30:00Z')

    // Assert
    expect(shown).toBe('13/12/26')
  })
})
