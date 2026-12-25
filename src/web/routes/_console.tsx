import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { meQuery } from '@/web/api/session'
import { AppShell, ConsoleShell } from '@/web/features/shell/app-shell'
import { ForbiddenPage } from '@/web/features/shell/placeholders'

/** Ledgerline staff get the console; a client who opens a console address gets the 403 page in their own shell. */
function ConsoleLayout() {
  // In cache from the root's check of the session, so this never suspends.
  const { data: me } = useSuspenseQuery(meQuery())

  if (me.kind !== 'compliance') {
    return (
      <AppShell title="No access">
        <ForbiddenPage />
      </AppShell>
    )
  }

  return (
    <ConsoleShell>
      <Outlet />
    </ConsoleShell>
  )
}

// The Compliance console: every /compliance page, in its own shell.
export const Route = createFileRoute('/_console')({
  component: ConsoleLayout,
})
