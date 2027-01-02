import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { waitForBackend } from '@/web/api/client'
import { createQueryClient } from '@/web/api/query-client'
import { onRecoveredError } from '@/web/api/recovered-error'
import { PENDING_VIEWS } from '@/web/lib/pending-views'
import { routeTree } from '@/web/routeTree.gen'

const createAppRouter = (path: string) => {
  const queryClient = createQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    // As main.tsx has them.
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    ...PENDING_VIEWS,
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  return { queryClient, router }
}

// Every page's code, loaded before the file's tests start: otherwise the first test to open a page waits for it, and
// on a slow machine runs out of time.
const { router: pages } = createAppRouter('/')
await Promise.all(Object.values(pages.routesById).map((route) => pages.loadRouteChunk(route)))

/**
 * The whole app as main.tsx starts it, on `path`, in StrictMode, once `backend` is listening. Returns the `user` who
 * acts on it, with its address and its Back button.
 */
export function startApp(path: string, backend = Promise.resolve()) {
  waitForBackend(backend)

  const { queryClient, router } = createAppRouter(path)

  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
    { onRecoverableError: onRecoveredError },
  )

  return {
    user: userEvent.setup(),
    address: () => router.state.location.href,
    goBack: () => router.history.back(),
  }
}
