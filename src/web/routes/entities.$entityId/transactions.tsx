import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { transactionsQuery } from '@/web/features/entity/api'
import { isFiltered, LedgerSearch } from '@/web/features/entity/transactions/ledger-search'
import { TransactionsLoading } from '@/web/features/entity/transactions/transactions-loading'
import { TransactionsPage } from '@/web/features/entity/transactions/transactions-page'

const routeApi = getRouteApi('/entities/$entityId/transactions')

function TransactionsRoute() {
  const { entityId } = routeApi.useParams()
  const navigate = routeApi.useNavigate()

  // Each keystroke, filter and sheet replaces the address, so Back leaves the ledger rather than undoing a letter.
  // It changes the newest address, not the one drawn: two quick changes both count.
  const onSearch = (change: LedgerSearch) =>
    void navigate({ search: (latest) => ({ ...latest, ...change }), replace: true, resetScroll: false })

  return <TransactionsPage entityId={entityId} search={routeApi.useSearch()} onSearch={onSearch} />
}

export const Route = createFileRoute('/entities/$entityId/transactions')({
  staticData: { title: 'Transactions' },
  validateSearch: (search) => LedgerSearch.parse(search),
  loaderDeps: ({ search }) => ({ filtered: isFiltered(search) }),
  // The accounts count the ledger's lines, so its skeleton has as many rows; the ledger streams in. How many a filter
  // leaves isn't known until it's here, so a filtered link waits for it rather than shift. A filter chosen on the page
  // doesn't: it applies to the lines already here.
  loader: async ({ context, params, deps, cause }) => {
    const ledger = context.queryClient.prefetchQuery(transactionsQuery(params.entityId))
    await context.queryClient.ensureQueryData(entityAccountsQuery(params.entityId))
    if (deps.filtered && cause !== 'stay') await ledger
  },
  pendingComponent: TransactionsLoading,
  component: TransactionsRoute,
})
