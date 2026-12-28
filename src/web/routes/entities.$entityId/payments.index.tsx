import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { paymentsQuery } from '@/web/features/entity/api'
import { PaymentsLoading } from '@/web/features/entity/payments/payments-loading'
import { PaymentsPage } from '@/web/features/entity/payments/payments-page'
import { filtersInUse, PaymentsSearch } from '@/web/features/entity/payments/payments-search'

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
  loaderDeps: ({ search }) => ({ filtered: filtersInUse(search) > 0 }),
  // Both start now, not when the table mounts, and the page draws its frame at once. How many payments a filter leaves
  // isn't known until they're here, so a filtered link waits for them rather than shift. A filter chosen on the page
  // doesn't: it applies to the payments already here.
  loader: async ({ context, params, deps, cause }) => {
    const table = Promise.all([
      context.queryClient.prefetchQuery(paymentsQuery(params.entityId)),
      context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId)),
    ])
    if (deps.filtered && cause !== 'stay') await table
  },
  pendingComponent: PaymentsLoading,
  component: PaymentsRoute,
})
