import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { paymentsQuery } from '@/web/features/entity/api'
import { PaymentsLoading } from '@/web/features/entity/payments/payments-loading'
import { PaymentsPage } from '@/web/features/entity/payments/payments-page'
import { PaymentsSearch } from '@/web/features/entity/payments/payments-search'

const routeApi = getRouteApi('/entities/$entityId/payments/')

function PaymentsRoute() {
  const { entityId } = routeApi.useParams()
  const navigate = routeApi.useNavigate()

  // Each tab and page replaces the address, so Back leaves the payments rather than undoing a tab.
  const onSearch = (search: PaymentsSearch) => void navigate({ search, replace: true, resetScroll: false })

  return <PaymentsPage entityId={entityId} search={routeApi.useSearch()} onSearch={onSearch} />
}

export const Route = createFileRoute('/entities/$entityId/payments/')({
  staticData: { title: 'Payments' },
  validateSearch: (search) => PaymentsSearch.parse(search),
  // Both start now, not when the table mounts; neither is awaited, so the page draws its frame at once.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(paymentsQuery(params.entityId))
    void context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId))
  },
  pendingComponent: PaymentsLoading,
  component: PaymentsRoute,
})
