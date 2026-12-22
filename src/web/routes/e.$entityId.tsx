import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'
import { AppShell, StartingShell } from '@/web/features/shell/app-shell'
import type { ShellEntity } from '@/web/features/shell/static-shell'
import { entitiesQuery, isApplication } from '@/web/api/entities'

// Entity-level pages: the shell with one entity's banking items.
export const Route = createFileRoute('/e/$entityId')({
  loader: async ({ context, params }): Promise<ShellEntity> => {
    const entities = await context.queryClient.ensureQueryData(entitiesQuery())
    const entity = entities.find((e) => e.id === params.entityId)
    // Applications have no banking pages until they go live (their preview arrives in slice 4.6).
    if (!entity || isApplication(entity)) throw notFound()

    return entity
  },
  // The shell draws while the entity loads, rather than a blank page.
  pendingComponent: StartingShell,
  // No minimum: the starting shell is the shell itself, so going as soon as it's ready can't flicker.
  pendingMinMs: 0,
  component: EntityLayout,
})

function EntityLayout() {
  const entity = Route.useLoaderData()

  return (
    <AppShell entity={entity}>
      <Outlet />
    </AppShell>
  )
}
