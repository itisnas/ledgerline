import { describe, expect, it } from 'vitest'
import { passwordStrength } from './password-strength'

describe('password strength', () => {
  it.each([
    ['', null],
    ['abc', 'Weak'],
    ['abcdefgh', 'Weak'],
    ['demo1234', 'Fair'],
    ['northlight2026', 'Good'],
    ['northlight-2026', 'Strong'],
  ])('%j is %s', (password, expected) => {
    // Act
    const strength = passwordStrength(password)

    // Assert
    expect(strength).toBe(expected)
  })
})
