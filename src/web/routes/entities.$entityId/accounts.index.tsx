import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { ibanRequestsQuery } from '@/web/features/entity/api'
import { AccountsPage } from '@/web/features/entity/accounts-page'

const routeApi = getRouteApi('/entities/$entityId/accounts/')

function AccountsRoute() {
  const { entityId } = routeApi.useParams()

  return <AccountsPage entityId={entityId} />
}

export const Route = createFileRoute('/entities/$entityId/accounts/')({
  staticData: { title: 'Accounts' },
  // Both start now, not when the cards mount; neither is awaited, so the page draws its frames at once.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId))
    void context.queryClient.prefetchQuery(ibanRequestsQuery(params.entityId))
  },
  component: AccountsRoute,
})
