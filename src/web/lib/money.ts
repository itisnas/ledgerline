import type { Currency } from '@/contract'
import { decimalsOf } from '@/domain/banking/balances'

/** The class that draws a currency's flag (src/web/styles/flags.css). */
export const currencyFlag = (currency: Currency) => `flag-${currency.toLowerCase()}`

const MINUS = '\u2212'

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

/** An amount a spreadsheet reads as a number, e.g. "-50000.00". */
export function plainAmount(minor: number, currency: Currency) {
  const decimals = decimalsOf(currency)

  return (minor / 10 ** decimals).toFixed(decimals)
}

/** An amount as a sentence says it, with its symbol, e.g. "£12,500.00". */
export const formatWithSymbol = (minor: number, currency: Currency) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(minor / 10 ** decimalsOf(currency))

/** A rate as markets quote it: to 4 decimal places, or 2 when buying yen (canvas EntityDash: "1.2716", "152.38"). */
export const formatRate = (rate: number, buy: Currency) => rate.toFixed(buy === 'JPY' ? 2 : 4)

/** Each currency's name, as a picker shows it beside the code: "GBP · Pound sterling". */
export const CURRENCY_NAMES: Record<Currency, string> = {
  GBP: 'Pound sterling',
  EUR: 'Euro',
  USD: 'US dollar',
  CHF: 'Swiss franc',
  AUD: 'Australian dollar',
  CAD: 'Canadian dollar',
  JPY: 'Japanese yen',
  NZD: 'New Zealand dollar',
  SGD: 'Singapore dollar',
  HKD: 'Hong Kong dollar',
  NOK: 'Norwegian krone',
  SEK: 'Swedish krona',
  DKK: 'Danish krone',
  AED: 'UAE dirham',
  CNY: 'Chinese yuan',
}
