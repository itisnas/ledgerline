import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { entityAccountsQuery } from '@/web/api/entities'
import { applicationQuery } from '@/web/features/onboarding/api'
import { loadLive } from '@/web/features/onboarding/live/load-live'
import { LiveLoading } from '@/web/features/onboarding/live/live-loading'
import { LivePage } from '@/web/features/onboarding/live/live-page'

const routeApi = getRouteApi('/_app/onboarding/$appId/live')

function LiveRoute() {
  const { appId } = routeApi.useParams()
  const { data: application } = useSuspenseQuery(applicationQuery(appId))
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(appId))

  return <LivePage application={application} accounts={accounts} />
}

export const Route = createFileRoute('/_app/onboarding/$appId/live')({
  staticData: { title: 'Welcome' },
  loader: ({ context, params, abortController }) => loadLive(context.queryClient, params.appId, abortController.signal),
  pendingComponent: LiveLoading,
  component: LiveRoute,
})
