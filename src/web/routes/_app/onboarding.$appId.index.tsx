import { createFileRoute, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { applicationQuery } from '@/web/api/applications'
import { ApiError } from '@/web/api/client'
import { ApplicationOverview } from '@/web/pages/onboarding/application-overview'
import { OverviewLoading } from '@/web/pages/onboarding/overview-loading'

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

function OverviewRoute() {
  const { appId } = Route.useParams()
  const { data: application } = useSuspenseQuery(applicationQuery(appId))

  return <ApplicationOverview application={application} />
}
