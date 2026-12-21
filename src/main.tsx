import { QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DirectionProvider } from '@/components/ui/direction'
import { Toaster } from '@/components/ui/sonner'
import { createQueryClient } from '@/api/query-client'
import { getDirection, watchSystemTheme } from '@/lib/preferences'
import { startMockApi } from '@/mocks/browser'
import { routeTree } from './routeTree.gen'
import './index.css'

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

// The mock backend must be listening before the first request.
await startMockApi()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <DirectionProvider direction={getDirection()}>
        <RouterProvider router={router} />
        <Toaster />
      </DirectionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
