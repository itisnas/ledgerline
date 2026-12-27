import { useRef } from 'react'
import { Currency, TransactionType, type AccountListing } from '@/contract'
import { Button } from '@/web/components/button'
import { ChoiceMenu } from '@/web/components/choice-menu'
import { SearchInput } from '@/web/components/search-input'
import { CURRENCY_NAMES } from '@/web/lib/money'
import { DateRange } from './date-range'
import { isFiltered, NO_FILTERS, type LedgerSearch } from './ledger-search'

const ALL = 'all'

const TYPE_CHOICES = [
  { value: ALL, label: 'All types' },
  ...TransactionType.options.map((type) => ({ value: type, label: type })),
]

/** Every account by name. */
const accountChoices = (accounts: AccountListing[]) => [
  { value: ALL, label: 'All accounts' },
  ...accounts.map(({ id, name }) => ({ value: id, label: name })),
]

/** The currencies the entity holds, in the contract's order. */
function currencyChoices(accounts: AccountListing[]) {
  const held = new Set(accounts.flatMap(({ balances }) => balances.map(({ currency }) => currency)))

  return [
    { value: ALL, label: 'All currencies' },
    ...Currency.options
      .filter((currency) => held.has(currency))
      .map((currency) => ({ value: currency, label: `${currency} · ${CURRENCY_NAMES[currency]}` })),
  ]
}

interface FilterMenuProps {
  /** Before the choice once there is one, e.g. "Type: Fee". */
  name: string
  value: string | undefined
  choices: { value: string; label: string }[]
  onChoose: (value: string) => void
}

/** A menu that says it lets everything through, or, tinted, the one thing it keeps. */
function FilterMenu({ name, value, choices, onChoose }: FilterMenuProps) {
  return (
    <ChoiceMenu
      name={value && name}
      value={value ?? ALL}
      choices={choices}
      active={value !== undefined}
      onChoose={onChoose}
    />
  )
}

interface LedgerFiltersProps {
  search: LedgerSearch
  accounts: AccountListing[]
  onFilter: (change: LedgerSearch) => void
}

/** The ledger's search and filters, the ones in use tinted (canvas Transactions, TransactionsRunning). */
export function LedgerFilters({ search, accounts, onFilter }: LedgerFiltersProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  /** Clear goes once pressed, so focus moves to the filters it cleared. */
  function clear() {
    onFilter(NO_FILTERS)
    groupRef.current?.focus()
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Filters"
      tabIndex={-1}
      className="flex flex-wrap items-center gap-2 outline-none"
    >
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
        choices={currencyChoices(accounts)}
        onChoose={(currency) => onFilter({ currency: Currency.safeParse(currency).data })}
      />
      <FilterMenu
        name="Type"
        value={search.type}
        choices={TYPE_CHOICES}
        onChoose={(type) => onFilter({ type: TransactionType.safeParse(type).data })}
      />
      <DateRange from={search.from} to={search.to} onChange={onFilter} />
      {isFiltered(search) && (
        <Button variant="tertiary" onClick={clear}>
          Clear
        </Button>
      )}
    </div>
  )
}
