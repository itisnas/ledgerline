import { Currency, type AccountListing } from '@/contract'
import { CURRENCY_NAMES } from '@/web/lib/money'

/** The choice that lets everything through. */
export const ALL = 'all'

/** Every account by name. */
export const accountChoices = (accounts: AccountListing[]) => [
  { value: ALL, label: 'All accounts' },
  ...accounts.map(({ id, name }) => ({ value: id, label: name })),
]

/** The currencies given, each once, in the contract's order. */
export function currencyChoices(currencies: Currency[]) {
  const offered = new Set(currencies)

  return [
    { value: ALL, label: 'All currencies' },
    ...Currency.options
      .filter((currency) => offered.has(currency))
      .map((currency) => ({ value: currency, label: `${currency} · ${CURRENCY_NAMES[currency]}` })),
  ]
}
