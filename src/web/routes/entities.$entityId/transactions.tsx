import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { transactionsQuery } from '@/web/features/entity/api'
import { withKnownAccount } from '@/web/features/entity/filter-choices'
import { askedFor, LedgerSearch } from '@/web/features/entity/transactions/ledger-search'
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
  // The accounts name the filters, and say whether there are lines at all; the ledger streams in. The search is read
  // from the address, not from `loaderDeps`: with those, every new page or filter is a new match, whose loading view
  // takes the place of the table. A change on the page itself is the table's to ask for: it keeps its headings and size meanwhile.
  loader: async ({ context: { queryClient }, params: { entityId }, location, cause }) => {
    const accounts = queryClient.ensureQueryData(entityAccountsQuery(entityId))
    if (cause === 'stay') return void (await accounts)

    const search = LedgerSearch.parse(location.search)
    // Whether a link's account is the entity's decides what to ask for; without one, both start at once.
    const known = search.account ? await accounts : []
    void queryClient.prefetchQuery(transactionsQuery(entityId, askedFor(withKnownAccount(search, known))))

    await accounts
  },
  pendingComponent: TransactionsLoading,
  component: TransactionsRoute,
})
