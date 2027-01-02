import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { payeesQuery } from '@/web/features/entity/api'
import { PayeesLoading } from '@/web/features/entity/payees/payees-loading'
import { PayeesPage } from '@/web/features/entity/payees/payees-page'
import { askedFor, PayeesSearch } from '@/web/features/entity/payees/payees-search'

const routeApi = getRouteApi('/entities/$entityId/payees')

function PayeesRoute() {
  const { entityId } = routeApi.useParams()
  const navigate = routeApi.useNavigate()

  // Each page replaces the address, so Back leaves the payees.
  const onSearch = (change: PayeesSearch) =>
    void navigate({ search: (latest) => ({ ...latest, ...change }), replace: true, resetScroll: false })

  return <PayeesPage entityId={entityId} search={routeApi.useSearch()} onSearch={onSearch} />
}

export const Route = createFileRoute('/entities/$entityId/payees')({
  staticData: { title: 'Payees' },
  validateSearch: PayeesSearch,
  // Starts now, not when the table mounts. Read from the address, not from `loaderDeps`: with those every page of payees
  // is a new match, whose loading view takes the table's place.
  loader: ({ context: { queryClient }, params: { entityId }, location }) => {
    void queryClient.prefetchQuery(payeesQuery(entityId, askedFor(PayeesSearch.parse(location.search))))
  },
  // A change on the page itself is the table's to ask for.
  shouldReload: ({ cause }) => cause !== 'stay',
  pendingComponent: PayeesLoading,
  component: PayeesRoute,
})
