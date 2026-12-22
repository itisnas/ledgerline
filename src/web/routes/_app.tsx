import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/web/components/shell/app-shell'

// Global-level pages: the shell without an entity.
export const Route = createFileRoute('/_app')({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})
