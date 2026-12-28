import { QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from '@/web/components/toaster'
import { waitForBackend } from '@/web/api/client'
import { createQueryClient } from '@/web/api/query-client'
import { onRecoveredError } from '@/web/api/recovered-error'
import { watchSystemTheme } from '@/web/lib/preferences'
import { PENDING_VIEWS } from '@/web/lib/pending-views'
import { routeTree } from './web/routeTree.gen'
import './web/index.css'

watchSystemTheme()

// Requests wait for the mock backend; the page draws without it, so its code (MSW, the seed data) loads apart from the
// app's. Only the fonts hold the first frame: a face starts loading when text needs it, so text would paint in the
// fallback font and visibly repaint a moment later. A font that fails to load must not keep the app from rendering.
waitForBackend(import('@/server/browser').then(({ startMockApi }) => startMockApi()))
await Promise.allSettled([...document.fonts].map((face) => face.load()))

const queryClient = createQueryClient()
const router = createRouter({
  routeTree,
  context: { queryClient },
  // Loaders read through TanStack Query, which owns caching.
  defaultPreloadStaleTime: 0,
  defaultPreload: 'intent',
  scrollRestoration: true,
  // The page scrolls inside the shell's panel, not the window, so a new page resets the panel too.
  scrollToTopSelectors: ['#page'],
  ...PENDING_VIEWS,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root to render into')

createRoot(root, { onRecoverableError: onRecoveredError }).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
)
