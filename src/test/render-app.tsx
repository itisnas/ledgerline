import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'

/**
 * Renders `ui` the way the app does: with TanStack Query and a router, starting on `/e/acme`.
 * `/` shows "Global dashboard", so tests can see navigation happen.
 */
export function renderApp(ui: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const root = createRootRoute({
    component: () => (
      <>
        {ui}
        <Outlet />
      </>
    ),
  })
  const routes = [
    createRoute({ getParentRoute: () => root, path: '/', component: () => <p>Global dashboard</p> }),
    createRoute({ getParentRoute: () => root, path: '/e/acme', component: () => null }),
    createRoute({ getParentRoute: () => root, path: '/design-system', component: () => null }),
  ]
  const router = createRouter({
    routeTree: root.addChildren(routes),
    history: createMemoryHistory({ initialEntries: ['/e/acme'] }),
  })
  return { router, ...render(<QueryClientProvider client={queryClient}>{<RouterProvider router={router} />}</QueryClientProvider>) }
}
