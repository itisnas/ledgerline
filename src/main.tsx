import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DirectionProvider } from '@/components/ui/direction'
import { Toaster } from '@/components/ui/sonner'
import { getDirection, watchSystemTheme } from '@/lib/preferences'
import { routeTree } from './routeTree.gen'
import './index.css'

watchSystemTheme()

const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DirectionProvider direction={getDirection()}>
      <RouterProvider router={router} />
      <Toaster />
    </DirectionProvider>
  </StrictMode>,
)
