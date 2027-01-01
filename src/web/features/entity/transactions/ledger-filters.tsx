import { Currency, TransactionType, type AccountListing } from '@/contract'
import { TRANSACTION_TYPE_LABEL } from '@/web/lib/banking-labels'
import { SearchInput } from '@/web/components/search-input'
import { DateRange } from '../date-range'
import { accountChoices, ALL, currencyChoices } from '../filter-choices'
import { FilterMenu, FilterRow } from '../filter-row'
import { isFiltered, NO_FILTERS, type LedgerSearch } from './ledger-search'

const TYPE_CHOICES = [
  { value: ALL, label: 'All types' },
  ...TransactionType.options.map((type) => ({ value: type, label: TRANSACTION_TYPE_LABEL[type] })),
]

/** The currencies the entity holds. */
const heldIn = (accounts: AccountListing[]) =>
  accounts.flatMap(({ balances }) => balances.map(({ currency }) => currency))

interface LedgerFiltersProps {
  search: LedgerSearch
  accounts: AccountListing[]
  onFilter: (change: LedgerSearch) => void
}

/** The ledger's search and filters, the ones in use tinted (canvas Transactions, TransactionsRunning). */
export function LedgerFilters({ search, accounts, onFilter }: LedgerFiltersProps) {
  return (
    <FilterRow clearLabel="Clear" filtered={isFiltered(search)} onClear={() => onFilter(NO_FILTERS)}>
      <SearchInput
        aria-label="Search description or reference"
        placeholder="Search description or reference"
        className="w-70"
        value={search.q ?? ''}
        onChange={(event) => onFilter({ q: event.target.value || undefined })}
      />
      <FilterMenu
        name="Account"
        value={search.account}
        choices={accountChoices(accounts)}
        onChoose={(account) => onFilter({ account: account === ALL ? undefined : account })}
      />
      <FilterMenu
        name="Currency"
        value={search.currency}
        choices={currencyChoices(heldIn(accounts), search.currency)}
        onChoose={(currency) => onFilter({ currency: Currency.safeParse(currency).data })}
      />
      <FilterMenu
        name="Type"
        value={search.type}
        choices={TYPE_CHOICES}
        onChoose={(type) => onFilter({ type: TransactionType.safeParse(type).data })}
      />
      <DateRange name="Dates" from={search.from} to={search.to} onChange={onFilter} />
    </FilterRow>
  )
}
