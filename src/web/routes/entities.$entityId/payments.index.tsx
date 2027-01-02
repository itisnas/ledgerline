import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { paymentQuery, paymentsQuery } from '@/web/features/entity/api'
import { withKnownAccount } from '@/web/features/entity/filter-choices'
import { PaymentsLoading } from '@/web/features/entity/payments/payments-loading'
import { PaymentsPage } from '@/web/features/entity/payments/payments-page'
import { askedFor, NEWEST_FIRST, PaymentsSearch } from '@/web/features/entity/payments/payments-search'

const routeApi = getRouteApi('/entities/$entityId/payments/')

function PaymentsRoute() {
  const { entityId } = routeApi.useParams()
  const navigate = routeApi.useNavigate()

  // Each tab, keystroke, filter and side sheet replaces the address, so Back leaves the payments rather than undoing a
  // letter.
  // It changes the newest address, not the one drawn: two quick changes both count.
  const onSearch = (change: PaymentsSearch) =>
    void navigate({ search: (latest) => ({ ...latest, ...change }), replace: true, resetScroll: false })

  return <PaymentsPage entityId={entityId} search={routeApi.useSearch()} onSearch={onSearch} />
}

export const Route = createFileRoute('/entities/$entityId/payments/')({
  staticData: { title: 'Payments' },
  validateSearch: (search) => PaymentsSearch.parse(search),
  // Both start now, not when the table mounts, and the page draws its frame at once. The search is read from the
  // address, not from `loaderDeps`: with those, every new page or filter is a new match, whose loading view takes the
  // place of the table.
  loader: async ({ context: { queryClient }, params: { entityId }, location }) => {
    const search = PaymentsSearch.parse(location.search)
    if (search.payment) void queryClient.prefetchQuery(paymentQuery(entityId, search.payment))
    const accounts = queryClient.prefetchQuery(entityAccountsQuery(entityId))
    // Whether a link's account is the entity's decides what to ask for.
    if (search.account) await accounts
    const known = queryClient.getQueryData(entityAccountsQuery(entityId).queryKey) ?? []
    const asked = askedFor(withKnownAccount(search, known), NEWEST_FIRST)
    void queryClient.prefetchQuery(paymentsQuery(entityId, asked))
  },
  // A change on the page itself is the table's to ask for: it keeps its headings and size meanwhile, and only it knows
  // how they are sorted. But a row's link, rested on, has its side sheet to ask for, and the router would skip that.
  shouldReload: ({ cause }) => cause !== 'stay',
  pendingComponent: PaymentsLoading,
  component: PaymentsRoute,
})
