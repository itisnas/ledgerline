import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { EXPORT } from '@/domain/banking/access'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { PageHeader } from '@/web/components/page-header'
import { transactionsQuery } from '../api'
import { ExportLedger } from './export-ledger'
import { LedgerFilters } from './ledger-filters'
import { LedgerPanel } from './ledger-panel'
import { accountIn, hasBalance, rowsOf } from './ledger-rows'
import type { LedgerSearch } from './ledger-search'
import { SampleLedger } from './sample-ledger'
import { TransactionSheet } from './transaction-sheet'

interface TransactionsPageProps {
  entityId: string
  search: LedgerSearch
  /** What changes in the search; the rest of it stays. */
  onSearch: (change: LedgerSearch) => void
}

/** One ledger of all the entity's money movement (canvas Transactions). */
export function TransactionsPage({ entityId, search: asked, onSearch }: TransactionsPageProps) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  // The route's loader has the accounts, so the filters and the skeleton's rows are right in the first frame.
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))
  // Watched, not suspended on: the page around the ledger stands while it loads.
  const { data: transactions = [] } = useQuery(transactionsQuery(entityId))
  const inPreview = entities.some((entity) => entity.id === entityId && isInPreview(entity))
  // An account that isn't the entity's, from an old link, filters nothing.
  const search = { ...asked, account: accountIn(accounts, asked)?.id }
  const rows = rowsOf(transactions, accounts, search)

  // A new filter starts from the first page of what it leaves.
  const filter = (change: LedgerSearch) => onSearch({ ...change, page: undefined })

  return (
    <>
      <PageHeader
        title="Transactions"
        actions={<ExportLedger rows={rows} withBalance={hasBalance(accounts, search)} />}
      />
      {/* In a preview there is nothing to filter, so the filters say when there will be, as every action does. */}
      <Can do={EXPORT} otherwise="read">
        <LedgerFilters search={search} accounts={accounts} onFilter={filter} />
      </Can>
      {inPreview ? (
        <SampleLedger entityId={entityId} />
      ) : (
        <LedgerPanel entityId={entityId} accounts={accounts} search={search} onSearch={onSearch} />
      )}
      <TransactionSheet
        transaction={transactions.find(({ id }) => id === search.line)}
        accounts={accounts}
        onClose={() => onSearch({ line: undefined })}
      />
    </>
  )
}
