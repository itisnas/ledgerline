import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { childrenOf, entitiesQuery, entityAccountsQuery, subAccountRequestsQuery } from '@/web/api/entities'
import { recentPaymentsQuery, subAccountsQuery, tradesQuery } from '@/web/features/entity/api'
import { DashboardLoading, EntityDashboard } from '@/web/features/entity/overview/entity-dashboard'

const routeApi = getRouteApi('/entities/$entityId/')

function DashboardRoute() {
  const { entityId } = routeApi.useParams()

  return <EntityDashboard entityId={entityId} />
}

function DashboardPending() {
  const { entityId } = routeApi.useParams()

  return <DashboardLoading entityId={entityId} />
}

export const Route = createFileRoute('/entities/$entityId/')({
  staticData: { title: 'Dashboard' },
  // Every panel's request starts now, not when the panel mounts; none is awaited, so the page draws at once (spec).
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId))
    void context.queryClient.prefetchQuery(recentPaymentsQuery(params.entityId))
    void context.queryClient.prefetchQuery(tradesQuery(params.entityId))

    // Only a parent has the card; the layout's loader has the entity list by now.
    const entities = context.queryClient.getQueryData(entitiesQuery().queryKey) ?? []
    if (childrenOf(entities, params.entityId).length > 0) {
      void context.queryClient.prefetchQuery(subAccountsQuery(params.entityId))
      void context.queryClient.prefetchQuery(subAccountRequestsQuery())
    }
  },
  // Drawn by the starting shell while the entity's loader runs, so a refresh shows the page's skeletons.
  pendingComponent: DashboardPending,
  component: DashboardRoute,
})
