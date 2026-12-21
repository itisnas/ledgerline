import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DirectionProvider } from '@/components/ui/direction'
import { Toaster } from '@/components/ui/sonner'
import { getDirection, watchSystemTheme } from '@/lib/preferences'
import { DesignSystemPage } from '@/pages/design-system'
import { App } from './App.tsx'
import './index.css'

watchSystemTheme()

// ponytail: two pages, a pathname check. TanStack Router replaces this in slice 0.4.
const path = '/' + location.pathname.slice(import.meta.env.BASE_URL.length)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DirectionProvider direction={getDirection()}>
      {path.startsWith('/design-system') ? <DesignSystemPage /> : <App />}
      <Toaster />
    </DirectionProvider>
  </StrictMode>,
)
