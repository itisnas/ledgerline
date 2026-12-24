import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { paymentsQuery, tradesQuery } from '@/web/features/entity/api'
import { EntityDashboard } from '@/web/features/entity/entity-dashboard'

const routeApi = getRouteApi('/e/$entityId/')

function DashboardRoute() {
  const { entityId } = routeApi.useParams()

  return <EntityDashboard entityId={entityId} />
}

export const Route = createFileRoute('/e/$entityId/')({
  staticData: { title: 'Dashboard' },
  // Every panel's request starts now, not when the panel mounts; none is awaited, so the page draws at once (spec).
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId))
    void context.queryClient.prefetchQuery(paymentsQuery(params.entityId))
    void context.queryClient.prefetchQuery(tradesQuery(params.entityId))
  },
  component: DashboardRoute,
})
