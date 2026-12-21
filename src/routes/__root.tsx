import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { meQuery } from '@/api/session'
import { AppShell } from '@/components/shell/app-shell'
import { NotFoundPage } from '@/pages/placeholders'
import { UnavailablePage } from '@/pages/unavailable'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title: the page header and the last breadcrumb. */
    title?: string
    /** The delivery-plan slice that replaces this placeholder. */
    slice?: string
  }
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Critical data: the session decides the shell, so it is in cache before the first frame.
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery()),
  component: Outlet,
  errorComponent: UnavailablePage,
  notFoundComponent: () => (
    <AppShell>
      <NotFoundPage />
    </AppShell>
  ),
})
