import { createFileRoute, getRouteApi, linkOptions, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { applicationQuery } from '@/web/features/onboarding/api'
import { sectionAt } from '@/web/features/onboarding/section-list'
import { SectionFrameLoading } from '@/web/features/onboarding/sections/section-frame'
import { SectionPage } from '@/web/features/onboarding/sections/section-page'
import { ApiError } from '@/web/api/client'
import type { PageMeta } from '@/web/features/shell/route-meta'

const routeApi = getRouteApi('/_app/onboarding/$appId/$step')

function SectionLoading() {
  const { appId, step } = routeApi.useParams()
  const section = sectionAt(step)
  if (!section) return null

  return <SectionFrameLoading appId={appId} section={section} />
}

function SectionRoute() {
  const { appId, step } = routeApi.useParams()
  const { data: application } = useSuspenseQuery(applicationQuery(appId))

  return <SectionPage application={application} step={step} />
}

export const Route = createFileRoute('/_app/onboarding/$appId/$step')({
  staticData: { title: 'Application section', trail: 'applications' },
  // Critical data, as on the overview: the section's answers decide the whole page.
  loader: async ({ context, params }): Promise<PageMeta> => {
    const section = sectionAt(params.step)
    if (!section) throw notFound()

    const application = await context.queryClient
      .ensureQueryData(applicationQuery(params.appId))
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) throw notFound()

        throw error
      })

    return {
      title: section,
      parent: {
        label: application.entityName,
        link: linkOptions({ to: '/onboarding/$appId', params: { appId: application.id } }),
      },
    }
  },
  // The section's title and save bar draw at once; its answers fill in.
  pendingComponent: SectionLoading,
  component: SectionRoute,
})
