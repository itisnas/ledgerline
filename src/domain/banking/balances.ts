import type { Balance, Currency } from '@/contract'

/** Static mid rates, as units of each currency one pound buys (spec: FX). */
const MID_RATES: Record<Currency, number> = {
  GBP: 1,
  EUR: 1.1883,
  USD: 1.2761,
  CHF: 1.1143,
  AUD: 1.948,
  CAD: 1.752,
  JPY: 194.5,
  NZD: 2.142,
  SGD: 1.715,
  HKD: 9.952,
  NOK: 13.72,
  SEK: 13.26,
  DKK: 8.865,
  AED: 4.687,
  CNY: 9.219,
}

/** Decimal places for a currency (JPY 0, the rest 2), from the platform's own currency data. */
export function decimalsOf(currency: Currency) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
}

/** An amount in whole units of its currency, e.g. 12.5 for 1250 pence. */
export const unitsOf = ({ currency, amount }: Pick<Balance, 'currency' | 'amount'>) =>
  amount / 10 ** decimalsOf(currency)

const inPounds = (balance: Balance) => unitsOf(balance) / MID_RATES[balance.currency]

/** What the balances are worth together in one currency at mid rates, in its minor units, rounded once at the end. */
export function balanceEstimate(balances: Balance[], into: Currency) {
  const pounds = balances.reduce((sum, balance) => sum + inPounds(balance), 0)

  return Math.round(pounds * MID_RATES[into] * 10 ** decimalsOf(into))
}

/** What a balance comes to once its pending payments go: the Balances table's Total. */
export const leftAfterPending = (balance: Balance) => balance.amount - (balance.pending ?? 0)
