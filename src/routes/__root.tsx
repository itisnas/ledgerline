import { createRootRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/components/shell/app-shell'
import { NotFoundPage } from '@/pages/placeholders'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title: the page header and the last breadcrumb. */
    title?: string
    /** The delivery-plan slice that replaces this placeholder. */
    slice?: string
  }
}

export const Route = createRootRoute({
  component: Outlet,
  notFoundComponent: () => (
    <AppShell>
      <NotFoundPage />
    </AppShell>
  ),
})
