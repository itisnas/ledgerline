export const CURRENCIES = [
  'GBP', 'EUR', 'USD', 'CHF', 'AUD', 'CAD', 'JPY', 'NZD', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'AED', 'CNY',
] as const
export type Currency = (typeof CURRENCIES)[number]

const MINUS = '\u2212'

/** Decimal places for a currency (JPY 0, the rest 2), from the platform's own currency data. */
export function decimalsOf(currency: Currency) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
}

/**
 * Formats an integer amount in minor units, without the currency code.
 * Debits get a true minus; credits get "+" only when `signed`.
 */
export function formatAmount(minor: number, currency: Currency, { signed = false } = {}) {
  const d = decimalsOf(currency)
  const abs = new Intl.NumberFormat('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }).format(
    Math.abs(minor) / 10 ** d,
  )
  if (minor < 0) return MINUS + abs
  return signed && minor > 0 ? '+' + abs : abs
}
