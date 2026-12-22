import { createFileRoute, getRouteApi, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { applicationQuery } from '@/web/features/onboarding/api'
import { ApplicationOverview } from '@/web/features/onboarding/overview/application-overview'
import { OverviewLoading } from '@/web/features/onboarding/overview/overview-loading'
import { ApiError } from '@/web/api/client'

const routeApi = getRouteApi('/_app/onboarding/$appId/')

function OverviewRoute() {
  const { appId } = routeApi.useParams()
  const { data: application } = useSuspenseQuery(applicationQuery(appId))

  return <ApplicationOverview application={application} />
}

export const Route = createFileRoute('/_app/onboarding/$appId/')({
  staticData: { title: 'Application', trail: 'applications' },
  // Critical data: the application decides the whole page, so it's awaited and the page draws once, complete.
  loader: ({ context, params }) =>
    context.queryClient
      .ensureQueryData(applicationQuery(params.appId))
      .then((application) => ({ title: application.entityName }))
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) throw notFound()

        throw error
      }),
  // The overview's frame draws at once; the application fills it in.
  pendingComponent: OverviewLoading,
  component: OverviewRoute,
})
