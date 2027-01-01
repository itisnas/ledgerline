import { Currency, PaymentStatus, type AccountListing } from '@/contract'
import { SearchInput } from '@/web/components/search-input'
import { STATUS_LABEL } from '@/web/lib/status'
import { DateRange } from '../date-range'
import { accountChoices, ALL, currencyChoices } from '../filter-choices'
import { FilterMenu, FilterRow } from '../filter-row'
import { AmountRange } from './amount-range'
import { filtersInUse, NO_FILTERS, type PaymentsSearch } from './payments-search'

const STATUS_CHOICES = [
  { value: ALL, label: 'Any status' },
  ...PaymentStatus.options.map((status) => ({ value: status, label: STATUS_LABEL[status] })),
]

interface PaymentFiltersProps {
  search: PaymentsSearch
  accounts: AccountListing[]
  /** Those the entity pays in, which it may not hold. */
  currencies: Currency[]
  onFilter: (change: PaymentsSearch) => void
}

/** The payments' search and filters, the ones in use tinted (canvas PaymentsFilters). */
export function PaymentFilters({ search, accounts, currencies, onFilter }: PaymentFiltersProps) {
  return (
    <FilterRow clearLabel="Clear all" filtered={filtersInUse(search) > 0} onClear={() => onFilter(NO_FILTERS)}>
      <SearchInput
        aria-label="Search ID, payee or reference"
        placeholder="Search ID, payee or reference"
        className="w-65"
        value={search.q ?? ''}
        onChange={(event) => onFilter({ q: event.target.value || undefined })}
      />
      {/* Every other tab is a status already. */}
      {!search.tab && (
        <FilterMenu
          name="Status"
          value={search.status}
          choices={STATUS_CHOICES}
          onChoose={(status) => onFilter({ status: PaymentStatus.safeParse(status).data })}
        />
      )}
      <FilterMenu
        name="Currency"
        value={search.currency}
        choices={currencyChoices(currencies, search.currency)}
        onChoose={(currency) => onFilter({ currency: Currency.safeParse(currency).data })}
      />
      <FilterMenu
        name="Account"
        value={search.account}
        choices={accountChoices(accounts)}
        onChoose={(account) => onFilter({ account: account === ALL ? undefined : account })}
      />
      <DateRange name="Created" from={search.from} to={search.to} onChange={onFilter} />
      <AmountRange min={search.min} max={search.max} onChange={onFilter} />
    </FilterRow>
  )
}
