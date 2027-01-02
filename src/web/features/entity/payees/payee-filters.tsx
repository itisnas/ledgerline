import { Currency, type PayeeSummary } from '@/contract'
import { SearchInput } from '@/web/components/search-input'
import { ALL, countryChoices, currencyChoices } from '../filter-choices'
import { FilterMenu, FilterRow } from '../filter-row'
import { isFiltered, NO_FILTERS, type PayeesSearch } from './payees-search'

interface PayeeFiltersProps extends Pick<PayeeSummary, 'countries' | 'currencies'> {
  search: PayeesSearch
  onFilter: (change: PayeesSearch) => void
}

/** The payees' search and filters, the ones in use tinted (canvas Payees). */
export function PayeeFilters({ search, countries, currencies, onFilter }: PayeeFiltersProps) {
  return (
    <FilterRow clearLabel="Clear" filtered={isFiltered(search)} onClear={() => onFilter(NO_FILTERS)}>
      <SearchInput
        aria-label="Search payees"
        placeholder="Search payees"
        className="w-70"
        value={search.q ?? ''}
        onChange={(event) => onFilter({ q: event.target.value || undefined })}
      />
      <FilterMenu
        name="Country"
        value={search.country}
        choices={countryChoices(countries, search.country)}
        onChoose={(country) => onFilter({ country: country === ALL ? undefined : country })}
      />
      <FilterMenu
        name="Currency"
        value={search.currency}
        choices={currencyChoices(currencies, search.currency)}
        onChoose={(currency) => onFilter({ currency: Currency.safeParse(currency).data })}
      />
    </FilterRow>
  )
}
