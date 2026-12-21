import { linkOptions } from '@tanstack/react-router'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useRouteMeta } from '@/lib/route-meta'
import type { ShellEntity } from '@/lib/static-shell'
import { Sidebar } from './sidebar'
import { TopBar, type Crumb } from './top-bar'

const RAIL_KEY = 'ledgerline-sidebar'
const narrow = '(max-width: 1023px)'

function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(narrow)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(narrow).matches,
  )
}

export function AppShell({ entity, children }: { entity?: ShellEntity; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(RAIL_KEY) === 'rail')
  // Below 1024px the sidebar is always the rail.
  const isNarrow = useNarrow()
  const rail = collapsed || isNarrow

  const { title } = useRouteMeta()
  const crumbs: Crumb[] = entity
    ? [{ label: entity.name, link: linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } }) }]
    : [{ label: 'All entities', link: linkOptions({ to: '/' }) }]
  // The dashboards are the level's root, so they end at the entity crumb.
  if (title && title !== 'Dashboard') crumbs.push({ label: title })

  return (
    <TooltipProvider delay={300}>
      <div className="flex min-h-screen">
        <Sidebar
          entity={entity}
          rail={rail}
          onToggleRail={() => {
            const next = !rail
            localStorage.setItem(RAIL_KEY, next ? 'rail' : 'full')
            setCollapsed(next)
          }}
        />
        <div className="relative flex min-w-0 flex-1 flex-col">
          <TopBar crumbs={crumbs} entity={entity} />
          <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 p-6">{children}</main>
          <footer className="px-6 pt-3 pb-4 text-caption text-ink-muted">Portfolio recreation. All data is fictional.</footer>
        </div>
      </div>
    </TooltipProvider>
  )
}
