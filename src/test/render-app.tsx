import { QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { PageAt } from './page-at'
import { ActionBarHost } from '@/web/components/action-bar'
import { Toaster } from '@/web/components/toaster'
import { createQueryClient } from '@/web/api/query-client'
import { onRecoveredError } from '@/web/api/recovered-error'
import { ACME } from '@/server/seeds/entity-ids'

/**
 * Renders `ui` the way the app does: with TanStack Query, toasts and a router, starting on Acme’s dashboard. Returns the
 * `user` who acts on it, with the router and what `render` returns.
 * `/`, `/sign-in`, `/mfa` and `/compliance` show a line of text, so tests can see navigation happen;
 * any other path shows "Page at <path>".
 */
export function renderApp(ui: ReactNode) {
  // The app's own client, so tests see what it adds (the failure toasts); retries off, so a failure shows at once.
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } })
  const root = createRootRoute({
    component: () => (
      <>
        <ActionBarHost>{ui}</ActionBarHost>
        <Outlet />
        <Toaster />
      </>
    ),
  })

  const routes = [
    createRoute({ getParentRoute: () => root, path: '/', component: () => <p>Global dashboard</p> }),
    createRoute({ getParentRoute: () => root, path: '/sign-in', component: () => <p>Sign-in page</p> }),
    createRoute({ getParentRoute: () => root, path: '/mfa', component: () => <p>Two-step verification page</p> }),
    createRoute({ getParentRoute: () => root, path: '/compliance', component: () => <p>Compliance console</p> }),
    createRoute({ getParentRoute: () => root, path: `/entities/${ACME}`, component: () => null }),
    createRoute({ getParentRoute: () => root, path: '/design-system', component: () => null }),
    createRoute({ getParentRoute: () => root, path: '$', component: PageAt }),
  ]
  const router = createRouter({
    routeTree: root.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [`/entities/${ACME}`] }),
  })

  return {
    user: userEvent.setup(),
    router,
    ...render(<QueryClientProvider client={queryClient}>{<RouterProvider router={router} />}</QueryClientProvider>, {
      onRecoverableError: onRecoveredError,
    }),
  }
}
