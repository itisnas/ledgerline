import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { paymentsQuery } from '@/web/features/entity/api'
import { PaymentsLoading } from '@/web/features/entity/payments/payments-loading'
import { PaymentsPage } from '@/web/features/entity/payments/payments-page'
import {
  askedFor,
  filtersInUse,
  NEWEST_FIRST,
  PaymentsSearch,
  withKnownAccount,
} from '@/web/features/entity/payments/payments-search'

const routeApi = getRouteApi('/entities/$entityId/payments/')

function PaymentsRoute() {
  const { entityId } = routeApi.useParams()
  const navigate = routeApi.useNavigate()

  // Each tab, keystroke and filter replaces the address, so Back leaves the payments rather than undoing a letter.
  // It changes the newest address, not the one drawn: two quick changes both count.
  const onSearch = (change: PaymentsSearch) =>
    void navigate({ search: (latest) => ({ ...latest, ...change }), replace: true, resetScroll: false })

  return <PaymentsPage entityId={entityId} search={routeApi.useSearch()} onSearch={onSearch} />
}

export const Route = createFileRoute('/entities/$entityId/payments/')({
  staticData: { title: 'Payments' },
  validateSearch: (search) => PaymentsSearch.parse(search),
  loaderDeps: ({ search }) => ({ search }),
  // Both start now, not when the table mounts, and the page draws its frame at once. How many payments a filter leaves
  // isn't known until they're here, so a filtered link waits for them rather than shift. A change on the page itself is
  // the table's to ask for: it keeps its rows meanwhile, and only it knows how they are sorted.
  loader: async ({ context: { queryClient }, params: { entityId }, deps: { search }, cause }) => {
    if (cause === 'stay') return

    const accounts = queryClient.prefetchQuery(entityAccountsQuery(entityId))
    // Whether a link's account is the entity's decides what to ask for.
    if (search.account) await accounts
    const known = queryClient.getQueryData(entityAccountsQuery(entityId).queryKey) ?? []
    const asked = askedFor(withKnownAccount(search, known), NEWEST_FIRST)
    const payments = queryClient.prefetchQuery(paymentsQuery(entityId, asked))

    if (filtersInUse(search) > 0) await Promise.all([accounts, payments])
  },
  pendingComponent: PaymentsLoading,
  component: PaymentsRoute,
})
