import { Currency, type AccountListing } from '@/contract'
import { countryName } from '@/web/lib/format'
import { CURRENCY_NAMES } from '@/web/lib/money'

/** The choice that lets everything through. */
export const ALL = 'all'

/** Every account by name. */
export const accountChoices = (accounts: AccountListing[]) => [
  { value: ALL, label: 'All accounts' },
  ...accounts.map(({ id, name }) => ({ value: id, label: name })),
]

/** An account that isn't the entity's, from an old link, filters nothing. */
export const withKnownAccount = <Search extends { account?: string }>(search: Search, accounts: AccountListing[]) => ({
  ...search,
  account: accounts.find(({ id }) => id === search.account)?.id,
})

/** The countries given and the one chosen, which a link can name before the others are known, by name. */
export function countryChoices(countries: string[], chosen?: string) {
  const offered = new Set(chosen ? [...countries, chosen] : countries)

  return [
    { value: ALL, label: 'All countries' },
    ...[...offered]
      .map((code) => ({ value: code, label: countryName(code) ?? code }))
      .toSorted((a, b) => a.label.localeCompare(b.label)),
  ]
}

/** The currencies given and the one chosen, which a link can name before the others are known, in the contract's order. */
export function currencyChoices(currencies: Currency[], chosen?: Currency) {
  const offered = new Set(chosen ? [...currencies, chosen] : currencies)

  return [
    { value: ALL, label: 'All currencies' },
    ...Currency.options
      .filter((currency) => offered.has(currency))
      .map((currency) => ({ value: currency, label: `${currency} · ${CURRENCY_NAMES[currency]}` })),
  ]
}
