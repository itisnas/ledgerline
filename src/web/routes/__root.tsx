import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { meQuery } from '@/web/api/session'
import { AppShell } from '@/web/components/shell/app-shell'
import type { Trail } from '@/web/components/shell/nav-items'
import { redirectOn401 } from '@/web/lib/redirect-on-401'
import { NotFoundPage } from '@/web/pages/placeholders'
import { UnavailablePage } from '@/web/pages/unavailable'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title: the page header and the last breadcrumb. */
    title?: string
    /** The delivery-plan slice that replaces this placeholder. */
    slice?: string
    /** Pages that belong under Applications: their breadcrumb starts there, and the sidebar marks it. */
    trail?: Trail
  }
}

/** Pages a signed-out visitor may open. The design system is a presenter tool with no user data. */
const PUBLIC_PATHS = ['/sign-in', '/sign-up', '/verify-email', '/forgot-password', '/mfa', '/design-system']

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Critical data: the session decides the shell, so it is in cache before the first frame.
  beforeLoad: async ({ context, location }) => {
    if (!PUBLIC_PATHS.includes(location.pathname)) await redirectOn401(context.queryClient.ensureQueryData(meQuery()), '/sign-in')
  },
  component: Outlet,
  errorComponent: UnavailablePage,
  notFoundComponent: () => (
    <AppShell>
      <NotFoundPage />
    </AppShell>
  ),
})
