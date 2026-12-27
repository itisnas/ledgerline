import { createFileRoute, getRouteApi, notFound, Outlet } from '@tanstack/react-router'
import { EntityAccess } from '@/web/components/access'
import { AppShell } from '@/web/features/shell/app-shell'
import { StartingShell } from '@/web/features/shell/starting-shell'
import { LivePreviewBanner } from '@/web/features/shell/preview-banner'
import { onlyFor } from '@/web/features/shell/only-for'
import type { ShellEntity } from '@/web/features/shell/static-shell'
import { entitiesQuery, summaryQuery } from '@/web/api/entities'
import { queryKeys } from '@/web/api/query-keys'
import { previewQuery } from '@/web/features/entity/api'
import { isApplication, isInPreview } from '@/domain/onboarding/applications'

const routeApi = getRouteApi('/entities/$entityId')

function EntityLayout() {
  const entity = routeApi.useLoaderData()

  return (
    <AppShell entity={entity}>
      <LivePreviewBanner entityId={entity.id} />
      <EntityAccess entityId={entity.id}>
        <Outlet />
      </EntityAccess>
    </AppShell>
  )
}

// Entity-level pages: the shell with one entity's banking items.
export const Route = createFileRoute('/entities/$entityId')({
  beforeLoad: onlyFor('client'),
  loader: async ({ context, params }): Promise<ShellEntity> => {
    // Asked for alongside the entities, so the critical data takes one round trip; awaited once the entity is known.
    void context.queryClient.prefetchQuery(summaryQuery(params.entityId))
    const entities = await context.queryClient.ensureQueryData(entitiesQuery())
    const entity = entities.find((e) => e.id === params.entityId)
    if (!entity) throw notFound()
    if (isInPreview(entity)) {
      await context.queryClient.ensureQueryData(previewQuery(entity.id))

      return entity
    }
    // Rejected, or approved but not live yet: no banking pages, and no preview of them either.
    if (isApplication(entity)) throw notFound()

    // Critical data (spec): the counts behind its banners and badges, so they're right in the first frame.
    const summary = await context.queryClient.ensureQueryData(summaryQuery(entity.id))
    // A live entity always has an account. With none, these answers left just before its accounts opened, and the
    // entities just after, so they're asked for again.
    if (summary.accounts === 0) {
      await context.queryClient.refetchQueries({ queryKey: queryKeys.entity(entity.id).all }, { throwOnError: true })
    }

    return entity
  },
  // The shell draws while the entity loads, rather than a blank page.
  pendingComponent: StartingShell,
  // No minimum: the starting shell is the shell itself, so going as soon as it's ready can't flicker.
  pendingMinMs: 0,
  component: EntityLayout,
})
