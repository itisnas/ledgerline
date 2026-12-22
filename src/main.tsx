import { QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from '@/web/components/toaster'
import { createQueryClient } from '@/web/api/query-client'
import { watchSystemTheme } from '@/web/lib/preferences'
import { startMockApi } from '@/server/browser'
import { routeTree } from './web/routeTree.gen'
import './web/index.css'

watchSystemTheme()

const queryClient = createQueryClient()
const router = createRouter({
  routeTree,
  context: { queryClient },
  // Loaders read through TanStack Query, which owns caching.
  defaultPreloadStaleTime: 0,
  basepath: import.meta.env.BASE_URL,
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// The mock backend must be listening before the first request. The fonts load first too: a face
// only starts loading when text needs it, so text would paint in the fallback font and visibly
// repaint a moment later. A font that fails to load must not keep the app from rendering.
const fonts = [...document.fonts].map((face) => face.load())
await Promise.all([startMockApi(), Promise.allSettled(fonts)])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
)
