import { createFileRoute, linkOptions, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { applicationQuery } from '@/web/api/applications'
import { ApiError } from '@/web/api/client'
import type { PageMeta } from '@/web/lib/route-meta'
import { sectionAt } from '@/web/lib/sections'
import { SectionFrameLoading } from '@/web/pages/onboarding/section-frame'
import { SectionPage } from '@/web/pages/onboarding/section-page'

export const Route = createFileRoute('/_app/onboarding/$appId/$step')({
  staticData: { title: 'Application section', trail: 'applications' },
  // Critical data, as on the overview: the section's answers decide the whole page.
  loader: async ({ context, params }): Promise<PageMeta> => {
    const section = sectionAt(params.step)
    if (!section) throw notFound()

    const application = await context.queryClient.ensureQueryData(applicationQuery(params.appId)).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) throw notFound()

      throw error
    })

    return { title: section, parent: { label: application.entityName, link: linkOptions({ to: '/onboarding/$appId', params: { appId: application.id } }) } }
  },
  // The section's title and save bar draw at once; its answers fill in.
  pendingComponent: SectionLoading,
  // 1ms, not 0: at 0 it shows even while a cached application answers, so moving between sections would flash it.
  pendingMs: 1,
  pendingMinMs: 0,
  component: SectionRoute,
})

function SectionLoading() {
  const { appId, step } = Route.useParams()
  const section = sectionAt(step)
  if (!section) return null

  return <SectionFrameLoading appId={appId} section={section} />
}

function SectionRoute() {
  const { appId, step } = Route.useParams()
  const { data: application } = useSuspenseQuery(applicationQuery(appId))

  return <SectionPage application={application} step={step} />
}
