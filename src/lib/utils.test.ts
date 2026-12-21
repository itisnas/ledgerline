import { expect, test } from 'vitest'
import { cn } from './utils'

test('custom type sizes and colours both survive a merge', () => {
  expect(cn('text-table text-on-primary')).toBe('text-table text-on-primary')
  expect(cn('text-caption', 'text-body')).toBe('text-body')
  expect(cn('text-ink', 'text-success')).toBe('text-success')
  expect(cn('shadow-card', 'shadow-sheet')).toBe('shadow-sheet')
})
