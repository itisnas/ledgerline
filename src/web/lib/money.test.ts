import { expect, test } from 'vitest'
import { decimalsOf, formatAmount } from './money'

test('two decimals with grouping, in minor units', () => {
  expect(formatAmount(124598750, 'GBP')).toBe('1,245,987.50')
  expect(formatAmount(5, 'EUR')).toBe('0.05')
})

test('JPY has no decimals', () => {
  expect(decimalsOf('JPY')).toBe(0)
  expect(formatAmount(1523800, 'JPY')).toBe('1,523,800')
})

test('debits use a true minus; credits get a plus only when signed', () => {
  expect(formatAmount(-111111, 'GBP')).toBe('\u22121,111.11')
  expect(formatAmount(420000, 'USD')).toBe('4,200.00')
  expect(formatAmount(420000, 'USD', { signed: true })).toBe('+4,200.00')
  expect(formatAmount(0, 'USD', { signed: true })).toBe('0.00')
})
