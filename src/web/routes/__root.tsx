import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet, useLocation } from '@tanstack/react-router'
import type { UserKind } from '@/contract'
import { meQuery, rememberSide } from '@/web/api/session'
import { AppShell } from '@/web/features/shell/app-shell'
import { PageLoading, StartingShell } from '@/web/features/shell/starting-shell'
import type { Trail } from '@/web/features/shell/nav-items'
import { isNoAccess } from '@/web/features/shell/only-for'
import { ForbiddenPage, NotFoundPage } from '@/web/features/shell/placeholders'
import { UnavailablePage } from '@/web/features/shell/unavailable'
import { useRescueLostFocus } from '@/web/features/shell/use-rescue-lost-focus'
import { redirectOn401 } from '@/web/features/auth/redirect-on-401'
import { PageAnnouncer } from '@/web/components/page-announcer'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Page title: the page header and the last breadcrumb. */
    title?: string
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
  useRescueLostFocus()

  return (
    <>
      <Outlet />
      <PageAnnouncer />
    </>
  )
}

/** The 404 page, or the 403 where `onlyFor` stopped a page that belongs to the other side. */
function NotFoundOrForbidden({ data }: { data?: unknown }) {
  if (isNoAccess(data)) {
    return (
      <AppShell title="No access">
        <ForbiddenPage />
      </AppShell>
    )
  }

  return (
    <AppShell title="Page not found">
      <NotFoundPage />
    </AppShell>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Critical data: the session decides the shell, so it is in cache before the first frame.
  // The side goes in the context, so the shell and every `onlyFor` read the same answer.
  beforeLoad: async ({ context, location }): Promise<{ side?: UserKind }> => {
    if (PUBLIC_PATHS.includes(location.pathname)) return {}

    const me = await redirectOn401(context.queryClient.ensureQueryData(meQuery()), '/sign-in')
    rememberSide(me.kind)

    return { side: me.kind }
  },
  pendingComponent: RootLoading,
  // No minimum: the starting shell is the shell itself, so going as soon as it's ready can't flicker.
  pendingMinMs: 0,
  component: Root,
  errorComponent: UnavailablePage,
  notFoundComponent: NotFoundOrForbidden,
})
