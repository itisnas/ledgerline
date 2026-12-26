import { createFileRoute, getRouteApi, linkOptions, notFound } from '@tanstack/react-router'
import { ApiError } from '@/web/api/client'
import { caseQuery } from '@/web/features/compliance/api'
import { WorkspaceSearch } from '@/web/features/compliance/workspace/review-sections'
import { WorkspaceLoading } from '@/web/features/compliance/workspace/workspace-loading'
import { WorkspacePage } from '@/web/features/compliance/workspace/workspace-page'
import type { PageMeta } from '@/web/features/shell/route-meta'

const route = getRouteApi('/_console/compliance/applications_/$appId')

/** A case opens on its first section. */
function Workspace() {
  const { appId } = route.useParams()
  const { section = 'type', sheet } = route.useSearch()
  const navigate = route.useNavigate()

  // Replaced, not added, so Back leaves the section rather than closing a sheet; and the page stays where it is.
  const onSheet = (opened?: string) =>
    void navigate({ search: (current) => ({ ...current, sheet: opened }), replace: true, resetScroll: false })

  return <WorkspacePage appId={appId} section={section} sheet={sheet} onSheet={onSheet} />
}

export const Route = createFileRoute('/_console/compliance/applications_/$appId')({
  staticData: { title: 'Application', fillsPanel: true },
  validateSearch: (search) => WorkspaceSearch.parse(search),
  // Critical data: the case is the whole page.
  loader: async ({ context, params }): Promise<PageMeta> => {
    const file = await context.queryClient.ensureQueryData(caseQuery(params.appId)).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) throw notFound()

      throw error
    })

    return {
      title: file.item.entityName,
      parent: { label: 'Applications', link: linkOptions({ to: '/compliance/applications' }) },
    }
  },
  pendingComponent: WorkspaceLoading,
  component: Workspace,
})
