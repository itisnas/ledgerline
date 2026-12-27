import { describe, expect, it } from 'vitest'
import { formatDate, formatFileSize, initialsOf, maskedIban } from './format'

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

describe('formatFileSize', () => {
  it('shows megabytes to one place, and smaller files in kilobytes', () => {
    // Act
    const sizes = [formatFileSize(1_887_437), formatFileSize(10 * 1024 * 1024), formatFileSize(48_000)]

    // Assert
    expect(sizes).toEqual(['1.8 MB', '10 MB', '47 KB'])
  })
})

describe('maskedIban', () => {
  it.each([
    ['GB33 NRTH 2045 7741 2398 76', 'GB33 NRTH…2398 76'],
    ['ES91 2100 0418 4502 0005 1332', 'ES91 2100…1332'],
    ['FR76 3000 6000 0112 3456 7890 189', 'FR76 3000…7890 189'],
  ])('shows whole groups at the start and end of %s', (iban, shown) => {
    // Act
    const masked = maskedIban(iban)

    // Assert
    expect(masked).toBe(shown)
  })
})
