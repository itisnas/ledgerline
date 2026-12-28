import { Currency, PaymentStatus, type AccountListing, type Payment } from '@/contract'
import { totalsOf } from '@/domain/banking/payments'
import { SearchInput } from '@/web/components/search-input'
import { DateRange } from '../date-range'
import { accountChoices, ALL, currencyChoices } from '../filter-choices'
import { FilterMenu, FilterRow } from '../filter-row'
import { AmountRange } from './amount-range'
import { filtersInUse, NO_FILTERS, type PaymentsSearch } from './payments-search'

const STATUS_CHOICES = [
  { value: ALL, label: 'Any status' },
  ...PaymentStatus.options.map((status) => ({ value: status, label: status })),
]

/** The currencies the entity pays in, which it may not hold. */
const paidIn = (payments: Payment[]) => payments.flatMap(totalsOf).map(({ currency }) => currency)

interface PaymentFiltersProps {
  search: PaymentsSearch
  accounts: AccountListing[]
  payments: Payment[]
  onFilter: (change: PaymentsSearch) => void
}

/** The payments' search and filters, the ones in use tinted (canvas PaymentsFilters). */
export function PaymentFilters({ search, accounts, payments, onFilter }: PaymentFiltersProps) {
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
        choices={currencyChoices(paidIn(payments))}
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
