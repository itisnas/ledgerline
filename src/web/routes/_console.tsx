import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/web/features/shell/app-shell'
import { onlyFor } from '@/web/features/shell/only-for'

// The Compliance console: every /compliance page, for Ledgerline staff.
export const Route = createFileRoute('/_console')({
  beforeLoad: onlyFor('compliance'),
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})
