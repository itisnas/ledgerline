import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { configure, render } from '@testing-library/react'
import { StrictMode } from 'react'
import { waitForBackend } from '@/web/api/client'
import { createQueryClient } from '@/web/api/query-client'
import { PENDING_VIEWS } from '@/web/lib/pending-views'
import { routeTree } from '@/web/routeTree.gen'

// The first page a file opens also loads its code, which on CI can outlast the usual 1s wait.
configure({ asyncUtilTimeout: 3000 })

/** The whole app as main.tsx starts it, on `path`, in StrictMode, once `backend` is listening. Returns its address and its Back button. */
export function startApp(path: string, backend = Promise.resolve()) {
  waitForBackend(backend)

  const queryClient = createQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...PENDING_VIEWS,
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )

  return { address: () => router.state.location.href, goBack: () => router.history.back() }
}
