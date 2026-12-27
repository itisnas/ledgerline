import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { RequestsPage } from '@/web/features/compliance/requests/requests-page'
import { RequestsSearch } from '@/web/features/compliance/requests/requests-search'

const route = getRouteApi('/_console/compliance/requests')

function Requests() {
  const navigate = route.useNavigate()

  // A tab replaces the address, so Back leaves the page rather than undoing a tab.
  return <RequestsPage search={route.useSearch()} onSearch={(search) => void navigate({ search, replace: true })} />
}

export const Route = createFileRoute('/_console/compliance/requests')({
  staticData: { title: 'Sub-account requests' },
  validateSearch: (search) => RequestsSearch.parse(search),
  component: Requests,
})
