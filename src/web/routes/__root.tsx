import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet, useLocation } from '@tanstack/react-router'
import { meQuery } from '@/web/api/session'
import { AppShell, PageLoading, StartingShell } from '@/web/features/shell/app-shell'
import type { Trail } from '@/web/features/shell/nav-items'
import { NotFoundPage } from '@/web/features/shell/placeholders'
import { UnavailablePage } from '@/web/features/shell/unavailable'
import { redirectOn401 } from '@/web/features/auth/redirect-on-401'
import { PageAnnouncer } from '@/web/components/page-announcer'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title: the page header and the last breadcrumb. */
    title?: string
    /** The delivery-plan slice that replaces this placeholder. */
    slice?: string
    /** Pages that belong under Applications: their breadcrumb starts there, and the sidebar marks it. */
    trail?: Trail
    /**
     * A page that fills the panel edge to edge, like the review workspace: no centred, padded column and no footer, so
     * it brings its own spacing and clears the collapsed rail itself.
     */
    fillsPanel?: boolean
  }
}

/** Pages a signed-out visitor may open. The design system is a presenter tool with no user data. */
const PUBLIC_PATHS = ['/sign-in', '/sign-up', '/verify-email', '/forgot-password', '/mfa', '/design-system']

/**
 * While the session or the page loads. The shell draws at once, and goes as soon as it's ready: it is the shell
 * itself, so there's no flicker to hide. The root waits while any page below it loads, so a page you open
 * signed out (verify email, two-step verification) gets its own loading view alone, never the app's shell.
 */
function RootLoading() {
  const pathname = useLocation({ select: (location) => location.pathname })
  if (PUBLIC_PATHS.includes(pathname)) return <PageLoading />

  return <StartingShell />
}

function Root() {
  return (
    <>
      <Outlet />
      <PageAnnouncer />
    </>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Critical data: the session decides the shell, so it is in cache before the first frame.
  beforeLoad: async ({ context, location }) => {
    if (!PUBLIC_PATHS.includes(location.pathname))
      await redirectOn401(context.queryClient.ensureQueryData(meQuery()), '/sign-in')
  },
  pendingComponent: RootLoading,
  // No minimum: the starting shell is the shell itself, so going as soon as it's ready can't flicker.
  pendingMinMs: 0,
  component: Root,
  errorComponent: UnavailablePage,
  notFoundComponent: () => (
    <AppShell title="Page not found">
      <NotFoundPage />
    </AppShell>
  ),
})
