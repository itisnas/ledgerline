import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { QueuePage } from '@/web/features/compliance/queue/queue-page'
import { QueueSearch } from '@/web/features/compliance/queue/queue-search'

const route = getRouteApi('/_console/compliance/applications')

function Queue() {
  const navigate = route.useNavigate()

  // Each keystroke and filter replaces the address, so Back leaves the queue rather than undoing a letter.
  return <QueuePage search={route.useSearch()} onSearch={(search) => void navigate({ search, replace: true })} />
}

export const Route = createFileRoute('/_console/compliance/applications')({
  staticData: { title: 'Applications' },
  validateSearch: (search) => QueueSearch.parse(search),
  component: Queue,
})
