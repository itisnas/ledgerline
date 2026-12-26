import { expect, test } from 'vitest'
import { cn } from './utils'

test.each([
  ['a custom type size and a colour both stay', ['text-table text-on-primary'], 'text-table text-on-primary'],
  ['the last type size wins', ['text-caption', 'text-body'], 'text-body'],
  ['the last colour wins', ['text-ink', 'text-success'], 'text-success'],
  ['the last shadow wins', ['shadow-card', 'shadow-sheet'], 'shadow-sheet'],
  ['our smaller type sizes replace a stock one', ['text-sm', 'text-compact', 'text-tag'], 'text-tag'],
  ['our corners replace a stock one', ['rounded-2xl', 'rounded-control', 'rounded-card'], 'rounded-card'],
  ['our title spacing replaces a stock one', ['tracking-tight', 'tracking-title'], 'tracking-title'],
])('merging classes, %s', (_rule, classes, merged) => {
  // Act
  const className = cn(...classes)

  // Assert
  expect(className).toBe(merged)
})
