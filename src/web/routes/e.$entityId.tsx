import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/web/components/shell/app-shell'
import { entitiesQuery, isApplication } from '@/web/api/entities'
import { APPROVALS, type ShellEntity } from '@/web/lib/static-shell'

// Entity-level pages: the shell with one entity's banking items.
export const Route = createFileRoute('/e/$entityId')({
  loader: async ({ context, params }): Promise<ShellEntity> => {
    const entities = await context.queryClient.ensureQueryData(entitiesQuery())
    const entity = entities.find((e) => e.id === params.entityId)
    // Applications have no banking pages until they go live (their preview arrives in slice 4.6).
    if (!entity || isApplication(entity)) throw notFound()

    return { ...entity, approvals: APPROVALS[entity.id] ?? 0 }
  },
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
