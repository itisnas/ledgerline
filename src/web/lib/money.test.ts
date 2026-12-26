import { expect, test } from 'vitest'
import type { Currency } from '@/contract'
import { formatAmount } from './money'

const AMOUNTS: [string, number, Currency, string][] = [
  ['two decimals with grouping, in minor units', 124598750, 'GBP', '1,245,987.50'],
  ['under one keeps its zero', 5, 'EUR', '0.05'],
  ['JPY has no decimals', 1523800, 'JPY', '1,523,800'],
  ['debits use a true minus', -111111, 'GBP', '\u22121,111.11'],
  ['credits get no plus', 420000, 'USD', '4,200.00'],
]

test.each(AMOUNTS)('%s', (_rule, minorUnits, currency, formatted) => {
  // Act
  const amount = formatAmount(minorUnits, currency)

  // Assert
  expect(amount).toBe(formatted)
})

test.each([
  ['a credit gets a plus', 420000, '+4,200.00'],
  ['zero gets no sign', 0, '0.00'],
])('signed, %s', (_rule, minorUnits, formatted) => {
  // Act
  const amount = formatAmount(minorUnits, 'USD', { signed: true })

  // Assert
  expect(amount).toBe(formatted)
})
