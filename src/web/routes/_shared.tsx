import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/web/features/shell/app-shell'

// Pages both sides use, each in their own shell.
export const Route = createFileRoute('/_shared')({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})
