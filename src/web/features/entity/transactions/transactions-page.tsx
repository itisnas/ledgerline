import { keepPreviousData, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { EXPORT } from '@/domain/banking/access'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { PageHeader } from '@/web/components/page-header'
import { transactionsQuery } from '../api'
import { withKnownAccount } from '../filter-choices'
import { ExportLedger } from './export-ledger'
import { LedgerFilters } from './ledger-filters'
import { LedgerPanel } from './ledger-panel'
import { askedFor, type LedgerSearch } from './ledger-search'
import { SampleLedger } from './sample-ledger'
import { TransactionSheet } from './transaction-sheet'

interface TransactionsPageProps {
  entityId: string
  search: LedgerSearch
  /** What changes in the search; the rest of it stays. */
  onSearch: (change: LedgerSearch) => void
}

/** One ledger of all the entity's money movement (canvas Transactions). */
export function TransactionsPage({ entityId, search: linked, onSearch }: TransactionsPageProps) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  // The route's loader has the accounts, so the filters are right in the first frame.
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))
  const inPreview = entities.some((entity) => entity.id === entityId && isInPreview(entity))
  const search = withKnownAccount(linked, accounts)
  const asked = askedFor(search)
  // Watched, not suspended on: the page around the ledger stands while it loads.
  const { data: ledger } = useQuery({ ...transactionsQuery(entityId, asked), placeholderData: keepPreviousData })

  // A new filter starts from the first page of what it leaves.
  const filter = (change: LedgerSearch) => onSearch({ ...change, page: undefined })

  return (
    <>
      <PageHeader
        title="Transactions"
        actions={<ExportLedger entityId={entityId} accounts={accounts} asked={asked} empty={!ledger?.total} />}
      />
      {/* In a preview there is nothing to filter, so the filters say when there will be, as every action does. */}
      <Can do={EXPORT} otherwise="read">
        <LedgerFilters search={search} accounts={accounts} onFilter={filter} />
      </Can>
      {inPreview ? (
        <SampleLedger entityId={entityId} />
      ) : (
        <LedgerPanel entityId={entityId} accounts={accounts} asked={asked} onSearch={onSearch} />
      )}
      <TransactionSheet
        entityId={entityId}
        lineId={search.line}
        listed={ledger?.items.find(({ id }) => id === search.line)}
        accounts={accounts}
        onClose={() => onSearch({ line: undefined })}
      />
    </>
  )
}
