import { describe, expect, it } from 'vitest'
import { formatDate, initialsOf } from './format'

describe('formatDate', () => {
  it('shows the UK date, wherever the viewer is', () => {
    // Act: 23:30 in London is already the next day in Singapore.
    const shown = formatDate('2026-12-13T23:30:00Z')

    // Assert
    expect(shown).toBe('13/12/26')
  })
})

describe('initialsOf', () => {
  it('takes the first letter of the first two names', () => {
    // Act
    const initials = initialsOf('Mary Ann Evans')

    // Assert
    expect(initials).toBe('MA')
  })
})
