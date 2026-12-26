import { expect, test } from 'vitest'
import { cn } from './utils'

test.each([
  ['a custom type size and a colour both stay', ['text-table text-on-primary'], 'text-table text-on-primary'],
  ['the last type size wins', ['text-caption', 'text-body'], 'text-body'],
  ['the last colour wins', ['text-ink', 'text-success'], 'text-success'],
  ['the last shadow wins', ['shadow-card', 'shadow-sheet'], 'shadow-sheet'],
])('merging classes, %s', (_rule, classes, merged) => {
  // Act
  const className = cn(...classes)

  // Assert
  expect(className).toBe(merged)
})
