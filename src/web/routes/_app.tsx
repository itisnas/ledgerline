import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/web/features/shell/app-shell'
import { onlyFor } from '@/web/features/shell/only-for'

// The client's global-level pages: the shell without an entity.
export const Route = createFileRoute('/_app')({
  beforeLoad: onlyFor('client'),
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})
