import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/components/shell/app-shell'
import { ENTITIES } from '@/lib/static-shell'

// Entity-level pages: the shell with one entity's banking items.
export const Route = createFileRoute('/e/$entityId')({
  loader: ({ params }) => {
    const entity = ENTITIES[params.entityId]
    if (!entity) throw notFound()
    return entity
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
