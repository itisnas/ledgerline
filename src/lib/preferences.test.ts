import { beforeEach, describe, expect, it } from 'vitest'
import { setDirection } from './preferences'

describe('direction preference', () => {
  beforeEach(() => localStorage.clear())

  it('right to left sets dir and lang on <html> and is remembered', () => {
    // Arrange: storage is cleared before each test, so the app starts left to right.

    // Act
    setDirection('rtl')

    // Assert
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    // The inline script in index.html reads this key before first paint.
    expect(localStorage.getItem('ledgerline-dir')).toBe('rtl')
  })

  it('left to right restores English', () => {
    // Arrange
    setDirection('rtl')

    // Act
    setDirection('ltr')

    // Assert
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('ledgerline-dir')).toBe('ltr')
  })
})
